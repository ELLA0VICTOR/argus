import * as SecureStore from 'expo-secure-store';
import { createSecureAuthorizationCache } from '../domain/walletAuthorization';

export const walletAuthorization = createSecureAuthorizationCache(SecureStore);
