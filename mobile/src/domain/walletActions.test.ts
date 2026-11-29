import test from 'node:test';
import assert from 'node:assert/strict';
import { Keypair, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import { ed25519 } from '@noble/curves/ed25519.js';
import { createWalletActions, type WalletDriver } from './walletActions.ts';

const owner = Keypair.fromSeed(new Uint8Array(32).fill(51));
const other = Keypair.fromSeed(new Uint8Array(32).fill(52));
function signedMessage(message: Uint8Array, signer = owner) {
  const payload = new Uint8Array(message.length + 64);
  payload.set(message); payload.set(ed25519.sign(message, signer.secretKey.subarray(0, 32)), message.length);
  return payload;
}
function transaction() {
  return new Transaction({ feePayer: owner.publicKey, recentBlockhash: new PublicKey(new Uint8Array(32).fill(9)).toBase58() })
    .add(SystemProgram.transfer({ fromPubkey: owner.publicKey, toPubkey: other.publicKey, lamports: 1 }));
}
function setup() {
  let address: string | undefined; let pinned: string | undefined; let requests = 0;
  const driver: WalletDriver = {
    connect: async () => { address = owner.publicKey.toBase58(); return { address: owner.publicKey }; },
    disconnect: async () => { address = undefined; }, currentAddress: () => address,
    expect: value => { pinned = value; },
    signTransactions: async tx => { requests++; tx.sign(owner); return tx; },
    signMessages: async message => { requests++; return signedMessage(message); },
  };
  return { driver, actions: createWalletActions(driver), requests: () => requests, pinned: () => pinned,
    switchAccount: () => { address = other.publicKey.toBase58(); } };
}
test('template wallet connection pins the chosen account and disconnect releases it', async () => {
  const state = setup(); const session = await state.actions.connectWallet();
  assert.equal(session.address, owner.publicKey.toBase58()); assert.equal(state.pinned(), session.address);
  await state.actions.disconnectWallet(session); assert.equal(state.pinned(), undefined);
});

test('securely hydrated provider account restores without opening the wallet or signing', async () => {
  const state = setup();
  assert.equal(state.actions.restoredWallet(), null);
  await state.actions.connectWallet();
  const restarted = createWalletActions(state.driver);
  assert.deepEqual(restarted.restoredWallet(), { address: owner.publicKey.toBase58() });
  assert.equal(state.requests(), 0);
  await restarted.disconnectWallet(restarted.restoredWallet()!);
  assert.equal(restarted.restoredWallet(), null);
});

test('restored account still enforces continuity before opening a signing request', async () => {
  const state = setup(); await state.actions.connectWallet();
  const session = createWalletActions(state.driver).restoredWallet()!;
  state.switchAccount();
  await assert.rejects(state.actions.signWalletTransaction(session, transaction()), /account changed/);
  assert.equal(state.requests(), 0);
});
test('wallet account mismatch blocks signing before a wallet request', async () => {
  const state = setup(); const session = await state.actions.connectWallet(); state.switchAccount();
  await assert.rejects(state.actions.signWalletTransaction(session, transaction()), /account changed/);
  await assert.rejects(state.actions.signWalletMessage(session, new Uint8Array([1])), /account changed/);
  assert.equal(state.requests(), 0);
});
test('template driver signs the exact transaction; the adapter never broadcasts', async () => {
  const state = setup(); const session = await state.actions.connectWallet();
  const tx = transaction(); const before = tx.serializeMessage();
  const signed = await state.actions.signWalletTransaction(session, tx);
  assert.ok(signed.serializeMessage().equals(before)); assert.ok(signed.verifySignatures());
});
test('changed and unsigned transactions returned by a wallet are rejected', async () => {
  const state = setup(); const session = await state.actions.connectWallet();
  state.driver.signTransactions = async tx => tx;
  await assert.rejects(state.actions.signWalletTransaction(session, transaction()), /changed or invalid/);
  state.driver.signTransactions = async tx => { tx.recentBlockhash = other.publicKey.toBase58(); tx.sign(owner); return tx; };
  await assert.rejects(state.actions.signWalletTransaction(session, transaction()), /changed or invalid/);
});
test('message signatures must match the exact requested text and selected account', async () => {
  const state = setup(); const session = await state.actions.connectWallet(); const message = new TextEncoder().encode('Argus: exact decision');
  assert.equal((await state.actions.signWalletMessage(session, message)).length, message.length + 64);
  state.driver.signMessages = async () => signedMessage(new Uint8Array([99]));
  await assert.rejects(state.actions.signWalletMessage(session, message));
  state.driver.signMessages = async text => signedMessage(text, other);
  await assert.rejects(state.actions.signWalletMessage(session, message));
});
test('a driver cannot mutate the requested message into a different signed decision', async () => {
  const state = setup(); const session = await state.actions.connectWallet(); const message = new Uint8Array([1,2,3]);
  state.driver.signMessages = async text => { text[0] = 9; return signedMessage(text); };
  await assert.rejects(state.actions.signWalletMessage(session, message));
  assert.deepEqual(message, new Uint8Array([1,2,3]));
});
test('account changes while the wallet is open invalidate the result', async () => {
  const state = setup(); const session = await state.actions.connectWallet();
  state.driver.signTransactions = async tx => { tx.sign(owner); state.switchAccount(); return tx; };
  await assert.rejects(state.actions.signWalletTransaction(session, transaction()), /account changed/);
});
