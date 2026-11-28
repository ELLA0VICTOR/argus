import { PublicKey } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';

export type DeviceRequest = { wallet: string; token: string; ts: number; nonce: string; signature: string };
export const expoToken = (value: unknown): value is string => typeof value === 'string' && /^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]{10,200}\]$/.test(value);
export function deviceMessage(vault: string, wallet: string, token: string, ts: number, nonce: string, remove = false): string {
  return `Argus: ${remove ? 'remove' : 'register'} Android alerts\nVault: ${vault}\nWallet: ${wallet}\nToken: ${token}\nTime: ${ts}\nNonce: ${nonce}`;
}
export function verifyDeviceRequest(vault: string, body: Record<string, unknown>, remove = false, now = Date.now()): DeviceRequest {
  const { wallet, token, ts, nonce, signature } = body;
  if (typeof wallet !== 'string' || !expoToken(token) || !Number.isSafeInteger(ts) || Math.abs(now / 1000 - Number(ts)) > 300 ||
    typeof nonce !== 'string' || !/^[a-f0-9]{32}$/.test(nonce) || typeof signature !== 'string' || signature.length > 100) throw new Error('Invalid or expired notification authorization.');
  const v = new PublicKey(vault); const w = new PublicKey(wallet);
  if (v.toBase58() !== vault || w.toBase58() !== wallet) throw new Error('Invalid notification address.');
  const sig = bs58.decode(signature);
  if (sig.length !== 64 || !nacl.sign.detached.verify(new TextEncoder().encode(deviceMessage(vault, wallet, token, Number(ts), nonce, remove)), sig, w.toBytes())) throw new Error('Notification signature does not match.');
  return { wallet, token, ts: Number(ts), nonce, signature };
}
export function pushNotification(token: string, alert: { id: string; vault: string; resolved?: boolean }) {
  if (!expoToken(token) || !/^al_[a-zA-Z0-9_-]{1,100}$/.test(alert.id)) throw new Error('Invalid notification target.');
  new PublicKey(alert.vault);
  return { to: token, title: 'Argus · Vault guardian', body: alert.resolved ? 'Vault activity was updated. Open Argus to review.' : 'A withdrawal needs your attention. Open Argus to review.',
    data: { type: 'withdrawal_alert', alert_id: alert.id, vault: alert.vault, url: `argus://alert/${alert.id}` },
    sound: 'default', channelId: 'argus-alerts', priority: 'high', ttl: 3600 };
}
