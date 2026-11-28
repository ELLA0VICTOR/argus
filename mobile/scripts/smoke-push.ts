// Local Sentinel API + real devnet SDK check. No real device is notified.
// Generated keys remain in memory; public-only evidence is saved under .program-check/.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { Connection, Keypair, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import { ed25519 } from '@noble/curves/ed25519.js';
import bs58 from 'bs58';
import { ArgusClient } from '../src/program/client.ts';
import { runTransaction, confirmSignedTransaction } from '../src/program/transactions.ts';
import { pushRegistrationMessage } from '../src/domain/push.ts';

const base = process.argv[2] ?? 'http://127.0.0.1:8789';
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw new Error('Run this check against a local Sentinel.');
if (!process.env.RPC_URL) throw new Error('Run with --env-file=../sentinel/.env and a devnet RPC_URL; the fee refund is a System transfer, not an Argus relay transaction.');
const connection = new Connection(process.env.RPC_URL, 'confirmed');
const client = new ArgusClient(connection), owner = Keypair.generate(), guardian = Keypair.generate(), outsider = Keypair.generate();
const checks: string[] = []; const pass = (s: string) => { checks.push(s); console.log('PASS', s); };
const post = async (path: string, body: unknown) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
const info = await (await fetch(base + '/v1/health')).json() as { test_mint: string; faucet: { funder: string } };
const drips = await Promise.all(Array.from({ length: 5 }, () => post('/v1/faucet', { wallet: owner.publicKey.toBase58() })));
assert.equal(drips.filter(r => r.status === 200).length, 1); pass('Five simultaneous faucet requests pay once');
const paid = await drips.find(r => r.status === 200)!.json() as { sol: number; sig: string };
assert.equal(paid.sol, 0.2); pass('New wallet receives 0.2 devnet SOL');
const id = BigInt(Date.now()), vault = client.vaultAddress(owner.publicKey, id)[0].toBase58();
const ix = await client.initializeVault(owner.publicKey, new PublicKey(info.test_mint), { vaultId: id, guardians: [guardian.publicKey], threshold: 1,
  aiGuardian: PublicKey.default, safeAddress: Keypair.generate().publicKey, delaySeconds: 60n, dailyLimit: 100000000n });
const created = await runTransaction(connection, owner.publicKey, [ix], async tx => { tx.partialSign(owner); return tx; }, () => {});
assert.equal(created.phase, 'confirmed'); pass('Create real empty devnet vault');
function authorization(token: string, signer = owner, remove = false) {
  const wallet = signer.publicKey.toBase58(), ts = Math.floor(Date.now() / 1000), nonce = randomBytes(16).toString('hex');
  const signature = bs58.encode(ed25519.sign(new TextEncoder().encode(pushRegistrationMessage(vault, wallet, token, ts, nonce, remove)), signer.secretKey.subarray(0, 32)));
  return { wallet, token, ts, nonce, signature };
}
const path = `/v1/vaults/${vault}/devices`;
const bodies = Array.from({ length: 6 }, (_, i) => authorization(`ExpoPushToken[disposableTestToken${i}]`));
const registrations = await Promise.all(bodies.map(b => post(path, b)));
assert.equal(registrations.filter(r => r.status === 200).length, 5);
assert.equal(registrations.filter(r => r.status === 429).length, 1); pass('Six simultaneous registrations respect five-device cap');
const accepted = bodies[registrations.findIndex(r => r.status === 200)];
assert.equal((await post(path, accepted)).status, 409); pass('Registration nonce replay refused');
assert.equal((await post(path, { ...accepted, token: 'ExpoPushToken[changedDeviceToken]' })).status, 401); pass('Changed device token invalidates signature');
assert.equal((await post(path, authorization('ExpoPushToken[outsiderDeviceToken]', outsider))).status, 403); pass('Non-member cannot register');
assert.equal((await post(path + '/remove', authorization(accepted.token, owner, true))).status, 200); pass('Owner removes own registration with scoped signature');
// Return unused fee SOL to the faucet using only this disposable owner's key.
const evidence = () => ({ at: new Date().toISOString(), vault, owner: owner.publicKey.toBase58(), checks,
  faucet_signature: paid.sig, creation_signature: created.signature,
  limits: 'Local disposable signers, fake device tokens, no push delivery or MWA approval tested. Remaining fake subscriptions require fixture cleanup.' });
writeFileSync('.program-check/push-smoke.json', JSON.stringify(evidence(), null, 2));
const recent = await connection.getLatestBlockhash('confirmed'), balance = await connection.getBalance(owner.publicKey, 'confirmed');
const refund = (lamports: number) => new Transaction({ feePayer: owner.publicKey, ...recent }).add(SystemProgram.transfer({ fromPubkey: owner.publicKey, toPubkey: new PublicKey(info.faucet.funder), lamports }));
const fee = (await connection.getFeeForMessage(refund(0).compileMessage(), 'confirmed')).value;
assert(fee !== null && balance > fee);
const tx = refund(balance - fee); // Leave exactly zero, rather than sub-rent dust.
tx.sign(owner); const returned = await connection.sendRawTransaction(tx.serialize(), { skipPreflight: false, maxRetries: 0 });
assert.equal((await confirmSignedTransaction(connection, returned, recent.lastValidBlockHeight)).value.err, null); pass('Unused devnet SOL returned to funder');
writeFileSync('.program-check/push-smoke.json', JSON.stringify({ ...evidence(), return_signature: returned }, null, 2));
console.log(`${checks.length}/${checks.length} checks passed. Public fixture vault: ${vault}`);
