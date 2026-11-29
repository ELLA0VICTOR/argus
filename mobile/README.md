# Argus Android

Native Expo / React Native client for the Argus devnet vault. It uses Mobile Wallet Adapter for wallet authorization, signing and message decisions. The main vault is live; the disconnected Savings screen is a clearly labelled read-only preview. The separate theft demo uses disposable test keys in memory and never the connected wallet.

Migrated on 2026-11-28 into the official Solana Mobile `expo-web3js-wallet` template architecture. Its crypto/router entry, splash/root layout, native MWA provider and Metro cache now run the app, with a SecureStore authorization cache and fixed devnet identity. See [migration notes](release/TEMPLATE-MIGRATION.md) and [verified provenance](release/template-provenance.json). This records an actual migration after the original Argus scaffold; organizer acceptance of the original-starting-point requirement remains separate.

The light, rounded design follows `../docs/DESIGN.md` and the web phone layout: Argus blue, white cards on a soft canvas, EB Garamond titles, Inter text/numbers and JetBrains Mono addresses. The painting and rounded eye logo are Argus assets. After the ink-logo intro, the app opens the vault interface directly. Home / Send / Activity / Guardians / Settings share the web tab structure.

## Implemented

- Discover, open and create classic SPL-token vaults. Name the vault locally, configure external guardians and threshold, safe address, allowance, delay and optional AI guardian.
- Open the exact new vault automatically after confirmation. Its wallet/address/action are saved with the signed transaction, and confirmed addresses become wallet-specific recovery hints. Verified account/balance data appears before activity finishes; a failed initial read offers a direct retry. Discovery reports its result explicitly.
- Get test dUSDC and SOL for fees from the hosted faucet. Show wallet funds when depositing.
- Deposit; instant, trusted and delayed sends; release matured withdrawals; cancel and freeze; guardian sweep to the preset safe address.
- Review, create, approve, veto, apply and close proposals. All nine governance actions are available in the compact proposal selector. The program enforces final roles and parameter validation.
- Refresh the on-chain vault every 12 seconds in the background, retaining the complete view and usable controls. Coalesce overlapping polls and reject reads superseded by a transaction. Decode activity through Anchor's IDL event parser; history failure does not block the core vault read.
- Poll real Sentinel alerts/watch log every six seconds while active. Bind each alert to its current decoded on-chain withdrawal. Critical alerts open the native Argus call; cancellation signs with MWA. Critical stand-down requires a guardian's exact signed message, matching the server rule.
- Route `argus://alert/<id>` and notification IDs into discovered real vaults. Never use payload amounts or destinations to build a transaction. Defer incoming alerts during an unresolved transaction or call.
- Format Send/deposit amounts with grouping commas and a decimal point while preserving every entered decimal. All transaction values remain exact BigInts/BNs.

The generated JSON/TS IDLs in `src/idl/` match `../app/src/idl/`: 14 instructions, four account types. Anchor handles layouts, discriminators, data and account flags; PDA prefixes come from IDL metadata. The program is **4LH7ikNGVVNaemB7eaLGUMbwSBHHqA2hKXTdrfhgD6nh**, deployed on devnet. Every signed transaction checks the devnet genesis hash, simulates first, verifies the returned operation and signatures, persists its signature before broadcast, uses preflight and never automatically resends. Only canonical wallet-added compute-limit/price prefixes are allowed, capped at 1.4M units and 0.0001 SOL priority fee; the exact signed result is re-simulated before sending. Programs, data, ordered accounts, privileges, signer, fee payer and blockhash cannot change. Unknown outcomes block another send across restart. Unreadable saved state pauses sending until recovery succeeds. Confirmation polls HTTP with a deadline instead of depending on the relay having WebSockets.

The default RPC is Sentinel's hosted `/v1/rpc/devnet`. Read/simulation failures can switch to the fixed public devnet RPC. A failed transaction submission is never retried by that fallback; its existing signature must be checked. A custom RPC override disables automatic fallback.

Android resolves all `buffer` imports to the native-safe Buffer already used by QuickCrypto. This preserves Buffer methods across Hermes slices for Anchor/Borsh decoding; desktop V8 alone does not reproduce that failure. Account layouts still come entirely from the generated IDL.

## Run in CMD

Use Node 24 and npm. From the repo root:

```cmd
cd mobile
npm ci
npm start
```

Install the development APK on Android and open Argus with the Metro QR code. Expo Go cannot supply QuickCrypto, WebRTC and the other native modules. If LAN transfer stalls:

```cmd
npx expo start --dev-client --tunnel
```

Current **standalone preview 0.1.4 / code 5**: [download APK](https://expo.dev/artifacts/eas/vO4RzHWAJkDHioIGkHoRwNLn5PKdeyGfROtAmu5q-XY.apk) ([EAS build 994863a0](https://expo.dev/accounts/vickytor/projects/argus-mobile/builds/994863a0-69e6-49aa-bbd9-5aeae21518eb)). It includes the official-template migration, bounded wallet fee-adjustment fix, Hermes account-decoder correction, automatic new-vault opening/recovery, quiet background refresh and restored wallet context. It embeds its JavaScript and needs no Metro server. ZIP integrity, package/version, signing-certificate identity, Firebase resources, upstream license and merged permissions were checked; final polling/restoration, signed-action, audio and push device checks remain. Install it over the existing Argus app. Saved wallet context restores automatically; connect Phantom on Solana Devnet if no saved authorization is available. SHA-256: `d29a0b7ed3e245600f70085acc3581b3e8870f4f7639774f8cc2484a736eae4e` (191,541,126 bytes). Pre-migration development clients lack the newly added native modules; rebuild with `npm run build:development` before using Metro with this source.

## Build/configuration

EAS is linked to `@vickytor/argus-mobile`, project `568c7aa0-0130-498e-b56f-5f93af5bda9b`, package `com.argus.vault`. The remote Android keystore is managed by Expo. Build scripts scope uploads to `mobile/` with `.easignore`; backend files, credentials, keypairs, `.env`, scratch and generated native output are excluded.

```cmd
npx eas-cli@latest login
npm run build:development
npm run build:preview
```

All native/build output belongs under ignored `mobile/android/`, `.program-check/` or `dist/`. `docs/audits/` holds readable reports/metadata only. Preview/production block camera, legacy external storage and the development overlay permission. Development retains its overlay capability; camera/storage remain blocked.

Public configuration, if needed, goes in ignored `mobile/.env`:

```dotenv
EXPO_PUBLIC_SENTINEL_LIVE_URL=https://argus-sentinel-six.vercel.app
EXPO_PUBLIC_SENTINEL_DEMO_URL=https://argus-sentinel-six.vercel.app
# Optional: a client-safe HTTPS devnet RPC instead of the hosted relay.
# EXPO_PUBLIC_SOLANA_RPC_URL=https://your-devnet-rpc.example
```

No server API key or guardian signing key belongs in an EXPO_PUBLIC value. `GOOGLE_SERVICES_JSON` accepts an ignored local/EAS file-variable path when FCM is configured. The older `EXPO_PUBLIC_SENTINEL_URL` belongs to the draft contract test client; the shipping entry does not import it.

## Voice and delivery scope

Twilio is dropped. Native voice uses the internet, public ElevenLabs agent `agent_3001m8ebdd1ee1yrp9ga4kcn2436`, and the dynamic variables owner_name, vault_name, amount, destination and reason. No ElevenLabs API key is shipped. Accept requests microphone permission and lazily starts the native WebRTC SDK. Buttons remain available for permission denial, connection failure or interruption. The decision gate prevents conflicting/duplicate/expired actions; backgrounding and teardown stop audio, including late connection setup.

For a real vault, Cancel uses the connected MWA wallet and Allow signs only a dismissal; neither moves funds. Owners cannot stand down a critical alert. The disposable theft demo instead posts decisions to its own `/v1/demo/:id/decision`, with bounded display-only caption relay. Its SSE connection resumes accepted event IDs after reconnects and discards interrupted frames.

**Foreground monitoring, native calls and signed Android notification registration are implemented.** Settings lets a current owner/guardian enable or remove this device's alerts through an exact wallet-signed message. Sentinel rechecks membership, rejects replayed registrations, limits devices, queues notifications durably, retries failures and processes Expo receipts. Alerts use `argus-alerts` and validated links; a late notification for a resolved alert opens activity. Firebase/Expo FCM v1 credentials are configured, the hosted backend is deployed, and the raw-devnet Helius trigger and daily cleanup cron were verified. Physical delivery tests are still required; do not infer that a phone received a notification from an API test.

This signed registration is the current hackathon extension. The older full SIWS/contacts draft remains separate; its mock/client tests do not constitute a live bearer-token or phone-contact feature. Firecrawl exact-address evidence is optional server-side enrichment. A matching report can name a victim as well as an attacker; missing reports never mean safe.

Native setup requires external guardian addresses and does not generate/export the web's optional backup-key file. After restart, the SDK hydrates the selected account from SecureStore and the screen restores its vault context. This read-only restoration does not open the wallet or sign anything: MWA still reauthorizes each signed action, rejects account changes, and explicit Disconnect clears authorization. Keep the owner and guardian keys separate. The program remains upgradeable; this is a test-token devnet build.

## Verification/audit

```cmd
npm run typecheck
npm test
npm run check:expo
npm run export:android
npm run smoke:live
```

`smoke:live` creates throwaway devnet keys only in memory, consumes faucet claims and creates test vaults. It exercises the mobile SDK and hosted service with local test signers; it does not test physical MWA. Public-only receipts go to ignored `.program-check/live-smoke.json`.

As of 2026-11-29 after the polling/restoration fixes: **113/113 automated tests**, TypeScript, Expo dependency compatibility and Android production export pass. A standalone Hermes regression reproduces the old Anchor/Borsh failure and verifies corrected decoding. Set `ARGUS_HERMES_BIN` to an official standalone Hermes executable in an ignored scratch directory, then run `npm run check:hermes`. This optional engine check is separate from the regular tests and from a physical phone test.

Victor confirmed native MWA creation, discovery/opening and deposit on Android. His creation transaction is finalized at slot 527348138. The final polling/restoration UI, native microphone/audio and real background delivery remain physical checks; use [the final checklist](release/FINAL-PHONE-CHECK.md). A targeted **8/8 deployed-devnet check** previously verified creation/deposit/freeze through simulated wallet fee additions; the **29/29 live SDK/hosted-service checks** remain recorded. See [the mobile audit](../docs/audits/codex-mobile-final.md), [vault-loading follow-up](../docs/audits/codex-mobile-vault-loading-2026-11-28.md), [submission follow-up](../docs/audits/codex-mobile-release-2026-11-29.md) and [public receipts](../docs/audits/codex-mobile-live-2026-11-27.json). An earlier explicit Solflare scam block is not declared cleared; see [the review packet](../docs/audits/codex-solflare-review-2026-11-28.md).

After template integration, the production dependency graph reports 8 advisories (3 high, 5 moderate, no critical), including the template wallet package's dependency paths. TOML, UUID and fingerprint minimatch are updated. Android's Metro resolver forces bigint-buffer's JS implementation; the production source map confirms both its Node addon and stream-json are absent. Remaining advisories track those upstream packages and dependents in Node tooling. stream-json 3 is incompatible with Jayson's v1 subpath imports, so it was not forced into the graph. This is not a clean dependency-audit claim. No audit-force downgrades were applied.

Store preparation and Firebase setup are documented in [release/README.md](release/README.md). The publisher is verified and four actual Android preview screenshots are prepared; release upload, wallet approvals and review remain separate from app implementation. [Seeker track readiness](release/SEEKER-READINESS.md) records the actual template migration evidence, remaining organizer eligibility question, pending physical connect/sign proof and a revised 2:45 video outline.

React/React DOM are pinned together. TypeScript 5.9 is intentionally retained for the Solana codec peer constraint and excluded only from Expo's compiler-version recommendation. Metro's rpc-websockets/noble export-fallback warnings remain nonfatal.
