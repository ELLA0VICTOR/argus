import type { PublicKey, Transaction } from '@solana/web3.js';
import { signatureFromSignedPayload } from '../sentinel/rules.ts';
import { validateWalletTransaction } from '../program/walletTransaction.ts';

export type WalletSession = { address: string };
export type WalletDriver = {
  connect(): Promise<{ address: PublicKey }>;
  disconnect(): Promise<void>;
  currentAddress(): string | undefined;
  expect(address: string | undefined): void;
  signTransactions(transaction: Transaction): Promise<Transaction>;
  signMessages(message: Uint8Array): Promise<Uint8Array>;
};

/** One template MWA provider owns authorization; retain Argus's checks. */
export function createWalletActions(driver: WalletDriver) {
  function requireAccount(session: WalletSession) {
    if (driver.currentAddress() !== session.address) throw new Error('The wallet account changed. Reconnect before signing.');
    driver.expect(session.address);
  }
  return {
    // Restoring the public account never signs; MWA reauthorizes each action.
    restoredWallet(): WalletSession | null {
      const address = driver.currentAddress();
      return address ? { address } : null;
    },
    async connectWallet(): Promise<WalletSession> {
      driver.expect(undefined);
      try {
        const account = await driver.connect();
        const session = { address: account.address.toBase58() };
        requireAccount(session);
        return session;
      } catch (error) { driver.expect(driver.currentAddress()); throw error; }
    },
    async disconnectWallet(session: WalletSession) {
      requireAccount(session);
      await driver.disconnect();
      driver.expect(undefined);
    },
    async signWalletMessage(session: WalletSession, message: Uint8Array) {
      requireAccount(session);
      const requested = message.slice();
      const signed = await driver.signMessages(message.slice());
      requireAccount(session);
      signatureFromSignedPayload(signed, requested, session.address);
      return signed;
    },
    async signWalletTransaction(session: WalletSession, transaction: Transaction) {
      requireAccount(session);
      const message = transaction.serializeMessage();
      const signed = await driver.signTransactions(transaction);
      requireAccount(session);
      validateWalletTransaction(message, signed);
      return signed;
    },
  };
}
