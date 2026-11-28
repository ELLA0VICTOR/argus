// Test-money faucet for the web app: 1,000 dUSDC, plus a little devnet SOL for
// fees when the wallet has almost none. Devnet only, rate-limited per wallet
// and per visitor address, and it never drains the funder.
import { LAMPORTS_PER_SOL, PublicKey, SystemProgram } from "@solana/web3.js";
import { createAssociatedTokenAccountIdempotentInstruction, createMintToInstruction, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { connection, sendIxs } from "./chain.ts";
import { ensureSchema, sql } from "./db.ts";
import { DemoError, ensureMint } from "./demo.ts";
import { loadKey } from "./keys.ts";
import { limit, visitorKey } from "./limits.ts";
import { randomUUID } from 'node:crypto';

const funder = loadKey("funder");
const DUSDC = 1_000n * 1_000_000n;
const SOL_DRIP = 0.2 * LAMPORTS_PER_SOL;
const SOL_IF_BELOW = 0.1 * LAMPORTS_PER_SOL;
const FUNDER_RESERVE = 1 * LAMPORTS_PER_SOL;
// Global caps per day, whatever the number of visitors or addresses: they
// bound what the funder can lose (each claim also pays ~0.002 SOL account rent).
const MAX_CLAIMS_PER_DAY = 300;
const MAX_SOL_DRIPS_PER_DAY = 15;
export const faucetInfo = { funder: funder.publicKey.toBase58(), sol_drip: SOL_DRIP / LAMPORTS_PER_SOL,
  sol_if_below: SOL_IF_BELOW / LAMPORTS_PER_SOL, reserve_sol: FUNDER_RESERVE / LAMPORTS_PER_SOL };

let ready: Promise<unknown> | null = null;
function ensureTable() {
  ready ??= ensureSchema().then(
    async () => {
      await sql`create table if not exists faucet_claims (
        wallet text not null,
        ip text not null,
        at timestamptz not null default now()
      )`;
      // One claim per wallet per 12-hour block, enforced by the database.
      await sql`alter table faucet_claims add column if not exists bucket text`;
      await sql`alter table faucet_claims add column if not exists sol boolean not null default false`;
      await sql`create unique index if not exists faucet_claims_wallet_bucket on faucet_claims (wallet, bucket)`;
      await sql`create table if not exists faucet_lock (id int primary key, holder text, expires timestamptz)`;
      await sql`insert into faucet_lock (id) values (1) on conflict do nothing`;
    },
  ).catch(error => { ready = null; throw error; });
  return ready;
}

export async function faucet(walletB58: string, rawIp: string) {
  limit("faucet", rawIp, 10, 60_000);
  try { if (new PublicKey(walletB58).toBase58() !== walletB58) throw new Error(); }
  catch { throw new DemoError(400, "That isn't a Solana address."); }
  await ensureTable();
  // Serialize the balance check and grant across serverless instances. Otherwise
  // simultaneous visitors can all spend the same observed reserve/cap budget.
  const holder = randomUUID(); const state: { sending: boolean; confirmed: boolean; bucket: string | null } = { sending: false, confirmed: false, bucket: null };
  const claimed = await sql`update faucet_lock set holder = ${holder}, expires = now() + interval '2 minutes'
    where id = 1 and (holder is null or expires < now()) returning id`;
  if (!claimed.length) throw new DemoError(429, 'The faucet is serving another wallet. Try again shortly.');
  try { return await payFaucet(walletB58, rawIp, state); }
  catch (error) {
    if (!state.sending && state.bucket) await sql`delete from faucet_claims where wallet = ${walletB58} and bucket = ${state.bucket}`;
    throw error;
  }
  finally {
    // An uncertain broadcast retains its lease and claim; do not pay again.
    if (!state.sending || state.confirmed) await sql`update faucet_lock set holder = null where id = 1 and holder = ${holder}`
      .catch(() => console.warn('[sentinel] faucet lease release deferred'));
  }
}

async function payFaucet(walletB58: string, rawIp: string, state: { sending: boolean; confirmed: boolean; bucket: string | null }) {
  const ip = visitorKey(rawIp);
  let wallet: PublicKey;
  try {
    wallet = new PublicKey(walletB58);
  } catch {
    throw new DemoError(400, "That isn't a Solana address.");
  }
  await ensureTable();
  const [{ w }] = (await sql`select count(*)::int as w from faucet_claims where wallet = ${wallet.toBase58()} and at > now() - interval '12 hours'`) as { w: number }[];
  if (w > 0) throw new DemoError(429, "This wallet already got test dUSDC recently. Try again in a few hours.");
  const [{ n }] = (await sql`select count(*)::int as n from faucet_claims where ip = ${ip} and at > now() - interval '1 day'`) as { n: number }[];
  if (n >= 5) throw new DemoError(429, "That's enough test money for today. Try again tomorrow.");
  const [{ total, drips }] = (await sql`select count(*)::int as total, count(*) filter (where sol)::int as drips from faucet_claims where at > now() - interval '1 day'`) as { total: number; drips: number }[];
  if (total >= MAX_CLAIMS_PER_DAY) throw new DemoError(503, "The faucet has given out all its test money for today. Try again tomorrow.");
  // Record first; the unique (wallet, 12-hour block) index makes parallel claims lose.
  const bucket = new Date(Math.floor(Date.now() / 43_200_000) * 43_200_000).toISOString();
  const claimed = await sql`insert into faucet_claims (wallet, ip, bucket) values (${wallet.toBase58()}, ${ip}, ${bucket}) on conflict (wallet, bucket) do nothing returning wallet`;
  if (claimed.length === 0) throw new DemoError(429, "This wallet already got test dUSDC recently. Try again in a few hours.");
  state.bucket = bucket;

  const mint = await ensureMint();
  const ata = getAssociatedTokenAddressSync(mint, wallet, true);
  const [walletSol, funderSol] = await Promise.all([connection.getBalance(wallet), connection.getBalance(funder.publicKey)]);
  const feeRentBudget = 0.01 * LAMPORTS_PER_SOL;
  if (funderSol <= FUNDER_RESERVE + feeRentBudget) {
    await sql`delete from faucet_claims where wallet = ${wallet.toBase58()} and bucket = ${bucket}`;
    throw new DemoError(503, 'The test-token faucet needs a devnet SOL top-up. Try again later.');
  }
  const giveSol = walletSol < SOL_IF_BELOW && funderSol > FUNDER_RESERVE + SOL_DRIP + feeRentBudget && drips < MAX_SOL_DRIPS_PER_DAY;
  if (giveSol) await sql`update faucet_claims set sol = true where wallet = ${wallet.toBase58()} and bucket = ${bucket}`;
  const ixs = [createAssociatedTokenAccountIdempotentInstruction(funder.publicKey, ata, wallet, mint), createMintToInstruction(mint, ata, funder.publicKey, DUSDC)];
  if (giveSol) ixs.push(SystemProgram.transfer({ fromPubkey: funder.publicKey, toPubkey: wallet, lamports: SOL_DRIP }));
  try {
    state.sending = true;
    const sig = await sendIxs(ixs, [funder]);
    state.confirmed = true;
    return { ok: true, sig, mint: mint.toBase58(), dusdc: "1,000.00", sol: giveSol ? SOL_DRIP / LAMPORTS_PER_SOL : 0 };
  } catch (e) {
    // Confirmation failure is not proof that the transfer never landed.
    console.warn('[sentinel] faucet confirmation uncertain');
    throw new DemoError(503, 'The test-token transfer could not be confirmed. Check your wallet before requesting again.');
  }
}
