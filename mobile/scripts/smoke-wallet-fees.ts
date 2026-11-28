// Deployed devnet check of the wallet-adjustment path. Not a physical MWA test.
// Every signing key is generated in memory and discarded; receipts are public only.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ComputeBudgetProgram, Connection, Keypair, PublicKey, SystemProgram, Transaction, type TransactionInstruction } from '@solana/web3.js';
import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import { ArgusClient } from '../src/program/client.ts';
import { createWalletActions } from '../src/domain/walletActions.ts';
import { confirmSignedTransaction, requireDevnet, runTransaction, saveTransaction } from '../src/program/transactions.ts';
import { createRpcFetch } from '../src/program/rpcFetch.ts';
import { HOSTED_SENTINEL_URL, LiveSentinel } from '../src/sentinel/live.ts';

const owner = Keypair.generate();
const api = new LiveSentinel();
const connection = new Connection(`${HOSTED_SENTINEL_URL}/v1/rpc/devnet`, { commitment: 'confirmed', fetch: createRpcFetch(true), disableRetryOnRateLimit: true });
const client = new ArgusClient(connection);
const values = new Map<string, string>();
const store = { getItemAsync: async (key: string) => values.get(key) ?? null, setItemAsync: async (key: string, value: string) => { values.set(key, value); } };
const checks: { label: string; signature?: string }[] = [];
const record = (label: string, signature?: string) => { checks.push({ label, signature }); console.log(`PASS ${checks.length}: ${label}`); };
const actions = createWalletActions({
  connect: async () => ({ address: owner.publicKey }), disconnect: async () => {},
  currentAddress: () => owner.publicKey.toBase58(), expect: () => {},
  signMessages: async () => { throw new Error('No message signing in this probe.'); },
  signTransactions: async tx => {
    tx.instructions.unshift(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 150_000 }), ComputeBudgetProgram.setComputeUnitLimit({ units: 500_000 }));
    tx.partialSign(owner); return tx;
  },
});
let session: Awaited<ReturnType<typeof actions.connectWallet>>;
let funded = false;
let refund: { status: string; signature?: string } = { status: 'not attempted' };
let vault: PublicKey | undefined;
async function send(label: string, instructions: TransactionInstruction[]) {
  const result = await runTransaction(connection, owner.publicKey, instructions, tx => actions.signWalletTransaction(session, tx), () => {}, pending => saveTransaction(store, pending));
  await saveTransaction(store, result);
  assert.equal(result.phase, 'confirmed', `${label}: ${result.message}`);
  assert.equal(result.programs?.[0], ComputeBudgetProgram.programId.toBase58());
  record(label, result.signature);
}
async function main() {
  const info = await api.health(); record('Hosted devnet identity');
  session = await actions.connectWallet();
  await api.faucet(owner.publicKey.toBase58()); funded = true; record('Ephemeral owner funded with test tokens');
  const mint = new PublicKey(info.test_mint); const id = BigInt(Date.now());
  vault = client.vaultAddress(owner.publicKey, id)[0];
  await send('Create deployed vault after bounded wallet fee adjustments', [await client.initializeVault(owner.publicKey, mint, {
    vaultId: id, guardians: [Keypair.generate().publicKey], threshold: 1, aiGuardian: PublicKey.default,
    safeAddress: Keypair.generate().publicKey, delaySeconds: 60n, dailyLimit: 100_000_000n,
  })]);
  const decoded = await client.fetchVault(vault); assert.ok(decoded.data.owner.equals(owner.publicKey)); record('Created vault has the requested owner');
  await send('Deposit 25 test dUSDC with the same wallet fee path', [await client.deposit(decoded, owner.publicKey, getAssociatedTokenAddressSync(mint, owner.publicKey), 25_000_000n)]);
  const token = getAssociatedTokenAddressSync(mint, vault, true);
  assert.equal((await connection.getTokenAccountBalance(token, 'confirmed')).value.amount, '25000000'); record('Exact deposit balance verified');
  await send('Owner Freeze with wallet fee adjustments', [await client.freeze(vault, owner.publicKey)]);
  assert.equal((await client.fetchVault(vault)).data.frozen, true);
  assert.equal((await connection.getTokenAccountBalance(token, 'confirmed')).value.amount, '25000000'); record('Frozen vault retains all 25 test dUSDC');
}
try { await main(); }
catch (error) { console.error('Fee-path devnet probe failed:', error instanceof Error ? error.message : 'Unknown failure'); process.exitCode = 1; }
finally {
  // Optional direct devnet RPC can return unused test SOL. Never print its URL.
  if (funded && process.env.RPC_URL) {
    try {
      const direct = new Connection(process.env.RPC_URL, { commitment: 'confirmed', disableRetryOnRateLimit: true });
      await requireDevnet(direct);
      const recent = await direct.getLatestBlockhash('confirmed'); const balance = await direct.getBalance(owner.publicKey, 'confirmed');
      const funder = new PublicKey('DjphNcEikuKAxLiqFP4mf9VBaQGjSpeHU1bMCe5rG6hL');
      const draft = new Transaction({ feePayer: owner.publicKey, ...recent }).add(SystemProgram.transfer({ fromPubkey: owner.publicKey, toPubkey: funder, lamports: 0 }));
      const fee = (await direct.getFeeForMessage(draft.compileMessage(), 'confirmed')).value;
      if (fee !== null && balance > fee) {
        const tx = new Transaction({ feePayer: owner.publicKey, ...recent }).add(SystemProgram.transfer({ fromPubkey: owner.publicKey, toPubkey: funder, lamports: balance - fee }));
        tx.sign(owner); const signature = await direct.sendRawTransaction(tx.serialize(), { skipPreflight: false, maxRetries: 0 });
        refund = { status: 'confirmation pending', signature };
        const result = await confirmSignedTransaction(direct, signature, recent.lastValidBlockHeight);
        if (!result.value.err) refund.status = 'confirmed';
      }
    } catch { refund.status = 'not verified; no automatic retry'; }
  }
  mkdirSync('.program-check', { recursive: true });
  writeFileSync('.program-check/wallet-fees-smoke.json', JSON.stringify({ date: '2026-11-28', scope: 'Hosted API + deployed devnet, simulated wallet fee additions; not actual Phantom/MWA hardware', passed: checks.length, expected: 8,
    owner: owner.publicKey.toBase58(), vault: vault?.toBase58(), checks, refund }, null, 2) + '\n');
  console.log(`Recorded ${checks.length}/8 checks; optional test-SOL refund: ${refund.status}.`);
}
