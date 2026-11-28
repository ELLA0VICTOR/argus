import type { ConfigContext, ExpoConfig } from 'expo/config';
import { existsSync, readFileSync } from 'node:fs';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Argus',
  slug: config.slug ?? 'argus-mobile',
  extra: {
    ...config.extra,
    // Include the upstream license in the installed app's public manifest.
    solanaMobileTemplate: {
      name: 'expo-web3js-wallet',
      revision: 'fd9c8e58d1fc608ae2ab0346ebfdeb5874a5b9d3',
      license: readFileSync('./release/solana-mobile-template-LICENSE.txt', 'utf8'),
    },
  },
  android: {
    ...config.android,
    blockedPermissions: [...new Set([
      ...(config.android?.blockedPermissions ?? []),
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      ...(['preview', 'production'].includes(process.env.EAS_BUILD_PROFILE ?? '') ? ['android.permission.SYSTEM_ALERT_WINDOW'] : []),
    ])],
    // EAS file variable or an ignored local file path; no service credentials in source.
    ...(process.env.GOOGLE_SERVICES_JSON || existsSync('./google-services.json')
      ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON || './google-services.json' } : {}),
  },
});
