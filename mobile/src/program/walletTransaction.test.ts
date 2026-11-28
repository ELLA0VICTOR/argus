import test from 'node:test';
import assert from 'node:assert/strict';
import { ComputeBudgetProgram, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';
import { Buffer } from 'buffer';
import { validateWalletTransaction } from './walletTransaction.ts';

function fixture() {
  const owner = Keypair.generate(); const destination = Keypair.generate();
  const tx = new Transaction({ feePayer: owner.publicKey, recentBlockhash: Keypair.generate().publicKey.toBase58() })
    .add(SystemProgram.transfer({ fromPubkey: owner.publicKey, toPubkey: destination.publicKey, lamports: 1 }));
  const original = tx.serializeMessage();
  const copy = () => Transaction.from(tx.serialize({ requireAllSignatures: false, verifySignatures: false }));
  const sign = (value: Transaction) => { value.sign(owner); return value; };
  return { owner, destination, tx, original, copy, sign };
}
const fees = () => [ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 150_000n }), ComputeBudgetProgram.setComputeUnitLimit({ units: 500_000 })];

test('a fully unchanged signed transaction is accepted', () => {
  const f = fixture(); assert.equal(validateWalletTransaction(f.original, f.sign(f.copy())).adjusted, false);
});
test('Phantom-style price and limit prefix preserves the exact operation within the fee cap', () => {
  for (const prefix of [fees(), fees().reverse()]) {
    const f = fixture(); const signed = f.copy(); signed.instructions.unshift(...prefix); f.sign(signed);
    const result = validateWalletTransaction(f.original, Transaction.from(signed.serialize()));
    assert.equal(result.adjusted, true);
    assert.deepEqual(result.programs, [ComputeBudgetProgram.programId.toBase58(), ComputeBudgetProgram.programId.toBase58(), SystemProgram.programId.toBase58()]);
  }
});
test('priority fee ceiling uses exact BigInt arithmetic, rounding up and a conservative missing-limit bound', () => {
  for (const [units, price, allowed] of [[1_000_000, 100_000n, true], [1_000_000, 100_001n, false],
    [1, 100_000_000_001n, false], [1_400_000, (1n << 64n) - 1n, false], [undefined, 100_000n, false]] as const) {
    const f = fixture(); const signed = f.copy();
    signed.instructions.unshift(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: price }));
    if (units !== undefined) signed.instructions.unshift(ComputeBudgetProgram.setComputeUnitLimit({ units }));
    f.sign(signed);
    if (allowed) assert.equal(validateWalletTransaction(f.original, signed).adjusted, true);
    else assert.throws(() => validateWalletTransaction(f.original, signed), /priority fee/);
  }
});
test('wallets cannot replace, remove or add operations even alongside valid fee settings', () => {
  const mutations = [
    (tx: Transaction) => { tx.instructions[0].data = Buffer.from(tx.instructions[0].data); tx.instructions[0].data[4] ^= 1; },
    (tx: Transaction) => { tx.instructions[0].keys[1].pubkey = Keypair.generate().publicKey; },
    (tx: Transaction) => { tx.instructions[0].programId = Keypair.generate().publicKey; },
    (tx: Transaction) => { tx.instructions.push(tx.instructions[0]); },
    (tx: Transaction) => { tx.instructions = []; },
  ];
  for (const mutate of mutations) {
    const f = fixture(); const signed = f.copy(); mutate(signed); signed.instructions.unshift(...fees()); f.sign(signed);
    assert.throws(() => validateWalletTransaction(f.original, signed), /changed or invalid/);
  }
});
test('blockhash and fee-payer changes cannot be hidden by wallet fee instructions', () => {
  const f = fixture(); const changedBlockhash = f.copy(); changedBlockhash.instructions.unshift(...fees());
  changedBlockhash.recentBlockhash = Keypair.generate().publicKey.toBase58(); f.sign(changedBlockhash);
  assert.throws(() => validateWalletTransaction(f.original, changedBlockhash), /changed or invalid/);
  const changedPayer = f.copy(); changedPayer.feePayer = f.destination.publicKey; changedPayer.instructions.unshift(...fees()); changedPayer.sign(f.owner, f.destination);
  assert.throws(() => validateWalletTransaction(f.original, changedPayer), /changed or invalid/);
});
test('account privilege escalation is rejected even with a valid owner signature', () => {
  const f = fixture(); f.tx.instructions = [new TransactionInstruction({ programId: Keypair.generate().publicKey,
    keys: [{ pubkey: f.owner.publicKey, isSigner: true, isWritable: false }, { pubkey: f.destination.publicKey, isSigner: false, isWritable: false }], data: Buffer.from([1]) })];
  const requested = f.tx.serializeMessage(); const signed = f.copy(); signed.instructions[0].keys[1].isWritable = true;
  signed.instructions.unshift(...fees()); f.sign(signed);
  assert.throws(() => validateWalletTransaction(requested, signed), /changed or invalid/);
});
test('duplicate, noncanonical, account-bearing and unsupported compute instructions are rejected', () => {
  const noncanonical = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 });
  noncanonical.data = Buffer.concat([noncanonical.data, Buffer.from([0])]);
  const accountBearing = ComputeBudgetProgram.setComputeUnitLimit({ units: 100_000 });
  accountBearing.keys = [{ pubkey: PublicKey.default, isSigner: false, isWritable: false }];
  const badPrefixes = [
    [fees()[0], fees()[0]], [fees()[1], fees()[1]], [noncanonical], [accountBearing],
    [ComputeBudgetProgram.requestHeapFrame({ bytes: 32_768 })],
    [ComputeBudgetProgram.setComputeUnitLimit({ units: 0 })],
    [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_001 })],
  ];
  for (const prefix of badPrefixes) {
    const f = fixture(); const signed = f.copy(); signed.instructions.unshift(...prefix); f.sign(signed);
    assert.throws(() => validateWalletTransaction(f.original, signed));
  }
});
test('compute instructions after an operation are rejected and original budget constraints cannot change', () => {
  const f = fixture(); const late = f.copy(); late.instructions.push(...fees()); f.sign(late);
  assert.throws(() => validateWalletTransaction(f.original, late), /changed or invalid/);
  f.tx.instructions.unshift(...fees()); const original = f.tx.serializeMessage(); const signed = f.copy();
  signed.instructions[0] = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 }); f.sign(signed);
  assert.throws(() => validateWalletTransaction(original, signed), /changed or invalid/);
});
test('unsigned and tampered signed transactions still fail before broadcast', () => {
  const f = fixture(); assert.throws(() => validateWalletTransaction(f.original, f.copy()), /changed or invalid/);
  const signed = f.copy(); signed.instructions.unshift(...fees()); f.sign(signed);
  signed.instructions[signed.instructions.length - 1].data[4] ^= 1;
  assert.throws(() => validateWalletTransaction(f.original, signed), /changed or invalid/);
});
