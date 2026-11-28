// Verify the downloaded official base against an immutable upstream revision.
// This records a migration; it never claims Argus originally began with it.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const revision = 'fd9c8e58d1fc608ae2ab0346ebfdeb5874a5b9d3';
const upstreamPath = 'mobile/expo-web3js-wallet';
const sources = ['index.js', 'polyfill.js', 'metro.config.js', 'app/_layout.tsx', 'components/app-providers.tsx', 'LICENSE'];
const hashes = [];
for (const file of sources) {
  const response = await fetch(`https://raw.githubusercontent.com/solana-mobile/templates/${revision}/${upstreamPath}/${file}`);
  if (!response.ok) throw new Error(`Could not verify upstream ${file}: ${response.status}`);
  const upstream = (await response.text()).replaceAll('\r\n', '\n');
  const downloaded = readFileSync(`${root}/.program-check/official-template-base/${file}`, 'utf8').replaceAll('\r\n', '\n');
  if (upstream !== downloaded) throw new Error(`Downloaded template differs from pinned upstream: ${file}`);
  hashes.push({ file, sha256_lf: createHash('sha256').update(upstream).digest('hex') });
}
const receipt = {
  date: '2026-11-28',
  method: 'Existing Argus feature code ported into the official Expo/web3.js wallet template bootstrap, routing and MWA provider architecture.',
  original_argus_mobile_commit: 'd2bc2e1',
  original_template_start_not_claimed: true,
  organizer_eligibility_confirmation: 'pending',
  cli: { package: 'solana-mobile', version: '0.6.0', command: 'npx.cmd --yes solana-mobile@0.6.0 create official-template-base --template expo-web3js-wallet --skip-install --skip-git --skip-init --pm npm' },
  template: { repository: 'https://github.com/solana-mobile/templates', revision, path: upstreamPath, license: 'Apache-2.0', verified_sources: hashes },
  adapted_runtime: {
    'index.js': 'Official polyfill-before-router bootstrap.',
    'polyfill.js': 'Official quick-crypto initialization.',
    'app/_layout.tsx': 'Official router/splash/provider root adapted to preserve active vault/transaction/voice state.',
    'components/app-providers.tsx': 'Official QueryClient/MobileWalletProvider structure; fixed Argus identity/devnet and SecureStore cache.',
    'metro.config.cjs': 'Official local transform cache retained alongside Argus security resolver overrides.',
    'src/services/wallet.ts': 'Existing vault actions now use the template wallet provider rather than a parallel MWA session.',
  },
  identity: { android_package: 'com.argus.vault', eas_project: '568c7aa0-0130-498e-b56f-5f93af5bda9b', scheme: 'argus', version: '0.1.2', version_code: 3 },
  upstream_license_copy: 'release/solana-mobile-template-LICENSE.txt',
  license_embedded_in_public_expo_manifest: true,
};
writeFileSync(`${root}/release/template-provenance.json`, JSON.stringify(receipt, null, 2) + '\n');
console.log(`Verified ${hashes.length} official base files at ${revision}; recorded actual migration provenance.`);
