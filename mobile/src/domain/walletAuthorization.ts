import { PublicKey } from '@solana/web3.js';
import type { WalletAuthorization, WalletAuthorizationCache } from '@wallet-ui/react-native-web3js';

export const WALLET_AUTHORIZATION_KEY = 'argus.wallet.devnet.authorization';
type Storage = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};

/** SecureStore holds only the selected account and token, never a private key. */
export function createSecureAuthorizationCache(storage: Storage) {
  let hydrated = false;
  let loading: Promise<void> | undefined;
  let authorization: WalletAuthorization | undefined;
  let expectedAddress: string | undefined;

  async function initialize() {
    if (hydrated) return;
    if (!loading) loading = (async () => {
      const raw = await storage.getItemAsync(WALLET_AUTHORIZATION_KEY);
      if (raw) {
        const data = JSON.parse(raw) as Record<string, unknown>;
        if (data.version !== 1 || data.chain !== 'solana:devnet' || typeof data.authToken !== 'string' ||
          !data.authToken || data.authToken.length > 1536 || typeof data.address !== 'string') {
          throw new Error('Stored wallet authorization is unreadable.');
        }
        const address = new PublicKey(data.address);
        const account = { address, publicKey: address, addressBase64: address.toBuffer().toString('base64') };
        authorization = { authToken: data.authToken, accounts: [account], selectedAccount: account };
      }
      hydrated = true;
    })().finally(() => { loading = undefined; });
    await loading;
  }

  const cache: WalletAuthorizationCache = {
    async get() { await initialize(); return authorization; },
    async set(value) {
      await initialize();
      if (!value || typeof value.authToken !== 'string' || !value.authToken || value.authToken.length > 1536) {
        throw new Error('The wallet returned invalid authorization.');
      }
      const address = value.selectedAccount.address.toBase58();
      if (!value.accounts.some(account => account.address.toBase58() === address) ||
        (expectedAddress && address !== expectedAddress)) throw new Error('The wallet account changed. Reconnect before signing.');
      const encoded = JSON.stringify({ version: 1, chain: 'solana:devnet', address, authToken: value.authToken });
      // A failed secure write must not publish a new SDK session.
      await storage.setItemAsync(WALLET_AUTHORIZATION_KEY, encoded);
      authorization = value;
    },
    async clear() {
      await initialize();
      await storage.deleteItemAsync(WALLET_AUTHORIZATION_KEY);
      authorization = undefined;
    },
  };
  return { cache, initialize, expect: (address: string | undefined) => { expectedAddress = address; } };
}
