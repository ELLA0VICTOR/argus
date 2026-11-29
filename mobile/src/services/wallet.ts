import { useMemo } from 'react';
import { Platform } from 'react-native';
import { transact, useMobileWallet } from '@wallet-ui/react-native-web3js';
import { PublicKey } from '@solana/web3.js';
import { createWalletActions } from '../domain/walletActions';
import { walletAuthorization } from './walletCache';

export type { WalletSession } from '../domain/walletActions';

/** Adapt the official template's single MWA provider to the vault UI. */
export function useWalletActions() {
  const wallet = useMobileWallet();
  const actions = useMemo(() => createWalletActions({
    connect: async () => {
      if (Platform.OS !== 'android') throw new Error('Wallet connection requires an Android build.');
      return wallet.connect();
    },
    disconnect: async () => {
      await transact(async nativeWallet => { await wallet.deauthorizeSession(nativeWallet); });
      await wallet.disconnect();
    },
    // Read the store at action time, not the previous React render's account.
    currentAddress: () => wallet.store.$selectedAccount.get()?.address.toBase58(),
    expect: walletAuthorization.expect,
    signTransactions: transaction => wallet.signTransactions(transaction),
    signMessages: message => wallet.signMessages(message),
  }), [wallet]);
  return { ...actions, restoredSession: actions.restoredWallet() };
}

export function validateVaultAddress(value: string): string {
  try { return new PublicKey(value.trim()).toBase58(); }
  catch { throw new Error('Enter a valid Solana vault account address.'); }
}
