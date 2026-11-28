import test from 'node:test';
import assert from 'node:assert/strict';
import { Keypair } from '@solana/web3.js';
import { createSecureAuthorizationCache, WALLET_AUTHORIZATION_KEY } from './walletAuthorization.ts';

const owner = Keypair.fromSeed(new Uint8Array(32).fill(41)).publicKey;
const other = Keypair.fromSeed(new Uint8Array(32).fill(42)).publicKey;
const account = (address = owner) => ({ address, publicKey: address, addressBase64: address.toBuffer().toString('base64') });
const authorization = (address = owner, authToken = 'test-token') => ({ accounts: [account(address)], selectedAccount: account(address), authToken });
function storage() {
  const data = new Map<string, string>();
  return { data, getItemAsync: async (key: string) => data.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => { data.set(key, value); },
    deleteItemAsync: async (key: string) => { data.delete(key); } };
}

test('template authorization cache stores the token securely and revives the selected PublicKey', async () => {
  const secure = storage(); const first = createSecureAuthorizationCache(secure);
  await first.cache.set(authorization());
  const raw = JSON.parse(secure.data.get(WALLET_AUTHORIZATION_KEY)!);
  assert.equal(raw.chain, 'solana:devnet'); assert.equal(raw.authToken, 'test-token');
  assert.deepEqual(Object.keys(raw).sort(), ['address', 'authToken', 'chain', 'version']);
  const restored = await createSecureAuthorizationCache(secure).cache.get();
  assert.ok(restored?.selectedAccount.address.equals(owner));
  assert.ok(restored?.selectedAccount.publicKey.equals(owner));
  assert.equal(restored?.selectedAccount.addressBase64, owner.toBuffer().toString('base64'));
});
test('account changes during reauthorization are rejected before replacing the SDK session', async () => {
  const secure = storage(); const cache = createSecureAuthorizationCache(secure);
  await cache.cache.set(authorization()); cache.expect(owner.toBase58());
  await assert.rejects(cache.cache.set(authorization(other)), /account changed/);
  assert.ok((await cache.cache.get())?.selectedAccount.address.equals(owner));
  assert.equal(JSON.parse(secure.data.get(WALLET_AUTHORIZATION_KEY)!).address, owner.toBase58());
  cache.expect(undefined); await cache.cache.set(authorization(other));
  assert.ok((await cache.cache.get())?.selectedAccount.address.equals(other));
});
test('a SecureStore write failure does not replace a working authorization', async () => {
  const secure = storage(); const cache = createSecureAuthorizationCache(secure);
  await cache.cache.set(authorization());
  secure.setItemAsync = async () => { throw new Error('secure write failed'); };
  await assert.rejects(cache.cache.set(authorization(other)), /secure write/);
  assert.ok((await cache.cache.get())?.selectedAccount.address.equals(owner));
});
test('corrupt or wrong-chain cached authorization fails closed and initialization can retry', async () => {
  const secure = storage(); secure.data.set(WALLET_AUTHORIZATION_KEY, '{bad');
  const cache = createSecureAuthorizationCache(secure);
  await assert.rejects(cache.initialize());
  secure.data.set(WALLET_AUTHORIZATION_KEY, JSON.stringify({ version: 1, chain: 'solana:mainnet', address: owner.toBase58(), authToken: 'test-token' }));
  await assert.rejects(cache.initialize(), /unreadable/);
  secure.data.delete(WALLET_AUTHORIZATION_KEY);
  await cache.initialize(); assert.equal(await cache.cache.get(), undefined);
});
test('disconnect clears the secure record; missing selected account and empty tokens are rejected', async () => {
  const secure = storage(); const cache = createSecureAuthorizationCache(secure);
  await assert.rejects(cache.cache.set(authorization(owner, '')), /invalid authorization/);
  await assert.rejects(cache.cache.set({ ...authorization(), accounts: [account(other)] }), /account changed/);
  await cache.cache.set(authorization()); await cache.cache.clear();
  assert.equal(secure.data.size, 0); assert.equal(await cache.cache.get(), undefined);
});
