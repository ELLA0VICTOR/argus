export const isExpoPushToken = (value: unknown): value is string => typeof value === 'string' && /^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]{10,200}\]$/.test(value);
export function pushRegistrationMessage(vault: string, wallet: string, token: string, ts: number, nonce: string, remove = false) {
  return `Argus: ${remove ? 'remove' : 'register'} Android alerts\nVault: ${vault}\nWallet: ${wallet}\nToken: ${token}\nTime: ${ts}\nNonce: ${nonce}`;
}
