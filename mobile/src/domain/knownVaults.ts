import { PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import type { TransactionState } from '../program/transactions.ts';

type Store = { getItemAsync(key: string): Promise<string | null>; setItemAsync(key: string, value: string): Promise<void> };
const canonical = (value: string) => new PublicKey(value).toBase58();
const storageKey = (wallet: string) => `argus.wallet.${canonical(wallet)}.vaults`;

/** Discovery hints only: every account is still read/validated on-chain. */
export async function knownVaults(store: Store, wallet: string): Promise<string[]> {
  const raw = await store.getItemAsync(storageKey(wallet));
  if (!raw) return [];
  const values: unknown = JSON.parse(raw);
  if (!Array.isArray(values) || values.length > 20) throw new Error('Saved vault list is unreadable.');
  return [...new Set(values.map(value => { if (typeof value !== 'string') throw new Error('Invalid saved vault address.'); return canonical(value); }))];
}
export async function rememberVault(store: Store, wallet: string, vault: string): Promise<string[]> {
  let previous: string[] = [];
  // A damaged discovery hint must not erase or bypass pending-transaction state.
  try { previous = await knownVaults(store, wallet); } catch {}
  const values = [...new Set([canonical(vault), ...previous])].slice(0, 20);
  await store.setItemAsync(storageKey(wallet), JSON.stringify(values));
  return values;
}
export function creationForWallet(state: TransactionState, wallet?: string): string | null {
  if (!wallet || state.wallet !== wallet || state.action !== 'createVault' || !state.vault || !state.signature ||
    !['sending', 'confirming', 'unknown', 'confirmed'].includes(state.phase)) return null;
  try { if (bs58.decode(state.signature).length !== 64 || canonical(state.vault) !== state.vault) return null; }
  catch { return null; }
  return state.vault;
}
