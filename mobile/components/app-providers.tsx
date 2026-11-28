// Adapted from solana-mobile/templates/mobile/expo-web3js-wallet (Apache-2.0).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MobileWalletProvider } from '@wallet-ui/react-native-web3js';
import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { connection } from '../src/program/runtime';
import { createRpcFetch } from '../src/program/rpcFetch';
import { walletAuthorization } from '../src/services/walletCache';

const identity = { name: 'Argus', uri: 'https://tryargus.vercel.app', icon: 'favicon.svg' };
const queryClient = new QueryClient();
const connectionConfig = {
  commitment: 'confirmed' as const,
  disableRetryOnRateLimit: true,
  confirmTransactionInitialTimeout: 45_000,
  fetch: createRpcFetch(!process.env.EXPO_PUBLIC_SOLANA_RPC_URL?.trim()),
};
type AlertRouting = { id: string | null; deliver: (id: string) => void; handled: () => void };
const AlertRouteContext = createContext<AlertRouting>({ id: null, deliver: () => {}, handled: () => {} });
export const useAlertRoute = () => useContext(AlertRouteContext).deliver;
export const useIncomingRoute = () => useContext(AlertRouteContext);

export function AppProviders({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const deliver = useCallback((value: string) => setId(value), []);
  const handled = useCallback(() => setId(null), []);
  const initialize = useCallback(async () => {
    setError(false);
    try { await walletAuthorization.initialize(); setReady(true); }
    catch { setError(true); }
  }, []);
  useEffect(() => { void initialize(); }, [initialize]);
  if (!ready) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 16, backgroundColor: '#fff' }}>
    {error ? <><Text>Could not read secure wallet storage. Restart Argus or retry.</Text><Pressable accessibilityRole="button" onPress={() => { void initialize(); }}><Text style={{ color: '#2563eb' }}>Retry</Text></Pressable></> : <ActivityIndicator color="#2563eb" />}
  </View>;
  return <QueryClientProvider client={queryClient}>
    <MobileWalletProvider chain="solana:devnet" endpoint={connection.rpcEndpoint}
      commitmentOrConfig={connectionConfig} identity={identity} cache={walletAuthorization.cache}>
      <AlertRouteContext.Provider value={{ id, deliver, handled }}>{children}</AlertRouteContext.Provider>
    </MobileWalletProvider>
  </QueryClientProvider>;
}
