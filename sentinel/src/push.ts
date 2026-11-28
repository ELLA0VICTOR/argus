// Wallet-bound Android subscriptions and a durable, retryable notification outbox.
// No notification operation can invoke a transaction signer.
import { createHash } from 'node:crypto';
import { PublicKey } from '@solana/web3.js';
import { sql, ensureSchema } from './db.ts';
import { accounts, connection, PROGRAM_ID, pda } from './chain.ts';
import { loadKey } from './keys.ts';
import { DemoError } from './demo.ts';
import { verifyDeviceRequest, pushNotification } from './push-protocol.ts';

let ready: Promise<unknown> | null = null;
async function tables() {
  ready ??= ensureSchema().then(async () => {
    await sql`create table if not exists push_devices (id text primary key, vault text not null, wallet text not null, token text not null,
      expires timestamptz not null, updated timestamptz not null default now(), unique(vault, wallet, token))`;
    await sql`create table if not exists push_nonces (wallet text not null, nonce text not null, at timestamptz not null default now(), primary key(wallet, nonce))`;
    await sql`create table if not exists push_scopes (vault text not null, wallet text not null, primary key(vault, wallet))`;
    await sql`create table if not exists push_outbox (id bigserial primary key, device_id text not null references push_devices(id) on delete cascade,
      alert_id text not null, status text not null default 'queued', attempts int not null default 0, due timestamptz not null default now(),
      locked_at timestamptz, ticket text, unique(device_id, alert_id))`;
    await sql`create index if not exists push_due on push_outbox(status, due)`;
  }).catch(e => { ready = null; throw e; });
  await ready;
}
async function members(vault: string): Promise<Set<string>> {
  const info = await connection.getAccountInfo(new PublicKey(vault), 'confirmed');
  if (!info?.owner.equals(PROGRAM_ID)) throw new DemoError(404, 'Vault not found.');
  const v = await accounts(loadKey('ai-guardian')).vault.fetch(new PublicKey(vault));
  if (!pda.vault(v.creator, BigInt(v.vaultId.toString())).equals(new PublicKey(vault))) throw new DemoError(404, 'Invalid vault account.');
  return new Set([v.owner.toBase58(), ...v.guardians.slice(0, v.guardianCount).map((g: PublicKey) => g.toBase58())]);
}
export async function registerDevice(vault: string, body: Record<string, unknown>, remove = false) {
  let r;
  try { r = verifyDeviceRequest(vault, body, remove); }
  catch { throw new DemoError(401, 'Notification authorization is invalid or expired. Sign again.'); }
  // Former members can always remove their own subscription, never add one.
  if (!remove && !(await members(vault)).has(r.wallet)) throw new DemoError(403, 'Only the current owner or a guardian can register alerts.');
  await tables();
  const nonce = await sql`insert into push_nonces (wallet, nonce) values (${r.wallet}, ${r.nonce}) on conflict do nothing returning nonce`;
  if (!nonce.length) throw new DemoError(409, 'That notification authorization was already used.');
  await sql`delete from push_nonces where at < now() - interval '1 day'`;
  const id = createHash('sha256').update([vault, r.wallet, r.token].join('\n')).digest('hex');
  if (remove) { await sql`delete from push_devices where id = ${id}`; return { ok: true, enabled: false }; }
  await sql`insert into push_scopes (vault, wallet) values (${vault}, ${r.wallet}) on conflict do nothing`;
  const [, registered] = await sql.transaction([
    sql`select wallet from push_scopes where vault = ${vault} and wallet = ${r.wallet} for update`,
    sql`insert into push_devices (id, vault, wallet, token, expires)
      select ${id}, ${vault}, ${r.wallet}, ${r.token}, now() + interval '90 days'
      where (select count(*) from push_devices where vault = ${vault} and wallet = ${r.wallet} and expires > now() and id <> ${id}) < 5
      on conflict (id) do update set expires = excluded.expires, updated = now() returning id`,
  ]);
  if (!registered.length) throw new DemoError(429, 'This wallet already has five alert devices for this vault.');
  return { ok: true, enabled: true, expires_in_days: 90 };
}
export async function queueAlertPush(vault: string, alertId: string) {
  await tables();
  await sql`insert into push_outbox (device_id, alert_id) select id, ${alertId} from push_devices where vault = ${vault} and expires > now()
    on conflict (device_id, alert_id) do nothing`;
  await processPush();
}
const headers = () => ({ 'Content-Type': 'application/json', ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}) });
export async function processPush() {
  await tables();
  await sql`delete from push_devices where expires < now()`;
  await sql`delete from push_nonces where at < now() - interval '1 day'`;
  await sql`update push_outbox set status = 'failed' where (status = 'sending' and attempts >= 5 and locked_at < now() - interval '1 minute')
    or (status = 'ticket' and locked_at < now() - interval '1 day')`;
  type Delivery = { id: string; device_id: string; alert_id: string; vault: string; wallet: string; token: string; attempts: number };
  const jobs = await sql`update push_outbox o set status = 'sending', locked_at = now(), attempts = attempts + 1 from push_devices d
    where d.id = o.device_id and o.id in (select id from push_outbox where attempts < 5 and due <= now()
      and (status = 'queued' or (status = 'sending' and locked_at < now() - interval '1 minute')) order by id limit 20 for update skip locked)
    returning o.id, o.device_id, o.alert_id, o.attempts, d.vault, d.wallet, d.token` as Delivery[];
  const memberships = new Map<string, Promise<Set<string>>>();
  await Promise.all(jobs.map(async j => {
    try {
      if (!memberships.has(j.vault)) memberships.set(j.vault, members(j.vault));
      if (!(await memberships.get(j.vault)!).has(j.wallet)) { await sql`delete from push_devices where id = ${j.device_id}`; return; }
      const alerts = await sql`select id, status from watch_alerts where id = ${j.alert_id}` as { id: string; status: string }[];
      if (!alerts.length) { await sql`update push_outbox set status = 'superseded' where id = ${j.id}`; return; }
      const response = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: headers(), redirect: 'error',
        signal: AbortSignal.timeout(12000), body: JSON.stringify(pushNotification(j.token, { id: j.alert_id, vault: j.vault, resolved: !['open', 'acting'].includes(alerts[0].status) })) });
      if (!response.ok) throw new Error('Push service unavailable');
      const data = await response.json() as { data?: { status?: string; id?: string; details?: { error?: string } } };
      const ticket = data.data;
      if (ticket?.details?.error === 'DeviceNotRegistered') { await sql`delete from push_devices where id = ${j.device_id}`; return; }
      if (ticket?.status !== 'ok' || !ticket.id) throw new Error('Push ticket refused');
      await sql`update push_outbox set status = 'ticket', ticket = ${ticket.id}, due = now() + interval '2 minutes' where id = ${j.id}`;
    } catch {
      const delay = Math.min(300, 10 * 2 ** j.attempts);
      await sql`update push_outbox set status = ${j.attempts >= 5 ? 'failed' : 'queued'}, due = now() + ${delay} * interval '1 second' where id = ${j.id}`;
    }
  }));
  const receipts = await sql`select o.id, o.device_id, o.ticket from push_outbox o where status = 'ticket' and due <= now() limit 100` as { id: string; device_id: string; ticket: string }[];
  if (receipts.length) {
    try {
      const response = await fetch('https://exp.host/--/api/v2/push/getReceipts', { method: 'POST', headers: headers(), redirect: 'error',
        signal: AbortSignal.timeout(12000), body: JSON.stringify({ ids: receipts.map(r => r.ticket) }) });
      if (!response.ok) return;
      const body = await response.json() as { data?: Record<string, { status?: string; details?: { error?: string } }> };
      for (const row of receipts) {
        const receipt = body.data?.[row.ticket];
        if (receipt?.details?.error === 'DeviceNotRegistered') await sql`delete from push_devices where id = ${row.device_id}`;
        else if (receipt) await sql`update push_outbox set status = ${receipt.status === 'ok' ? 'delivered' : 'failed'} where id = ${row.id}`;
        else await sql`update push_outbox set due = now() + interval '5 minutes' where id = ${row.id}`;
      }
    } catch { /* Stored tickets remain pending for the next worker call. */ }
  }
  return { processed: jobs.length };
}
