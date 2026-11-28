// Adapted from the official expo-web3js-wallet root layout (Apache-2.0).
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback } from 'react';
import { View } from 'react-native';
import 'react-native-reanimated';
import App from '../App';
import { AppProviders } from '../components/app-providers';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const onLayout = useCallback(() => { void SplashScreen.hideAsync().catch(() => {}); }, []);
  // Keep recovery and voice state mounted when an alert changes the route.
  return <View style={{ flex: 1 }} onLayout={onLayout}>
    <AppProviders><App /><Slot /></AppProviders>
  </View>;
}
