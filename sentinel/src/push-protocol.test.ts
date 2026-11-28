import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { deviceMessage, verifyDeviceRequest, pushNotification } from './push-protocol.ts';
const kp = Keypair.generate(), vault = Keypair.generate().publicKey.toBase58(), wallet = kp.publicKey.toBase58();
const token = 'ExpoPushToken[abcdefghijklmnop]', ts = 1800000000, nonce = 'a'.repeat(32);
const signature = bs58.encode(nacl.sign.detached(new TextEncoder().encode(deviceMessage(vault, wallet, token, ts, nonce)), kp.secretKey));
const body = { wallet, token, ts, nonce, signature };
test('device signature binds operation, token, vault, wallet and timestamp', () => {
  assert.equal(verifyDeviceRequest(vault, body, false, ts * 1000).wallet, wallet);
  assert.throws(() => verifyDeviceRequest(vault, body, true, ts * 1000));
  assert.throws(() => verifyDeviceRequest(Keypair.generate().publicKey.toBase58(), body, false, ts * 1000));
  assert.throws(() => verifyDeviceRequest(vault, { ...body, token: 'ExpoPushToken[anotherDeviceToken]' }, false, ts * 1000));
  assert.throws(() => verifyDeviceRequest(vault, body, false, (ts + 301) * 1000));
});
test('push uses exact validated deep link, native channel and private lock-screen text', () => {
  const p = pushNotification(token, { id: 'al_test123', vault });
  assert.equal(p.data.url, 'argus://alert/al_test123'); assert.equal(p.channelId, 'argus-alerts');
  assert(!JSON.stringify(p).includes(wallet));
  assert.throws(() => pushNotification(token, { id: 'al_test/../../x', vault }));
});
