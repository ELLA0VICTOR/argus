# Official-template migration

Migrated 2026-11-28 at Victor's request. Argus now runs the official template's router/bootstrap and MWA provider architecture, with its existing vault features ported into that base. Replacement APK 0.1.2 is built and artifact-verified. This does not claim organizer acceptance of the original-starting-point requirement.

## Origin and actual integration

The official CLI successfully generated the `expo-web3js-wallet` starter. From ignored `mobile/.program-check/`:

```cmd
npx.cmd --yes solana-mobile@0.6.0 create official-template-base --template expo-web3js-wallet --skip-install --skip-git --skip-init --pm npm
```

The download used `solana-mobile/templates` main. Six downloaded base files subsequently matched the immutable upstream revision `fd9c8e58d1fc608ae2ab0346ebfdeb5874a5b9d3` exactly after line-ending normalization. `scripts/template-provenance.mjs` reproduces that verification and writes [template-provenance.json](template-provenance.json) with hashes, adapted paths and migration history.

The changes run in the shipping app:

- `index.js` and `polyfill.js`: official crypto-before-router bootstrap.
- `app/_layout.tsx`: official router/splash/provider layout, adapted to keep the vault, transaction recovery and voice session mounted across alert-route changes.
- `components/app-providers.tsx`: official QueryClient/MobileWalletProvider architecture, fixed to the Argus identity and devnet HTTPS RPC. The existing screens now use this single MWA provider; the old parallel session implementation was replaced.
- `src/services/wallet.ts`: template-provider actions connected to existing vault controls. Account continuity and exact signed-message checks are retained. A SecureStore authorization cache replaces the SDK's default AsyncStorage cache and correctly revives the selected PublicKey. Connection remains explicit after launch.
- `app/alert/[id].tsx` and `app/+native-intent.tsx`: bounded ID-only alert routing; transaction parameters, foreign origins and malformed intents cannot select an operation.
- `metro.config.cjs`: official per-project transform cache plus the existing Argus security resolver overrides.

Expo Router and its native dependencies, QueryClient and `@wallet-ui/react-native-web3js` are installed and locked. Compatible versions retain Expo 58, React 19.3, React Native 0.88 and web3.js 1.99. Sample wallet routes/assets, location logging and multi-network selection were not carried into the product. The untouched starter remains ignored; the adapted runtime above ships in the app, so this is not just an unused starter download.

The Apache-2.0 license is supplied in `solana-mobile-template-LICENSE.txt` and embedded in the installed app's public Expo manifest. The current EAS project, `com.argus.vault`, `argus` links, Firebase configuration and remote signing key are preserved. The replacement is version **0.1.2 / code 3**. The old installed APK is unchanged until the replacement is installed. A public-source/config backup remains ignored under `.program-check/pre-template-migration/`; no environment files or signing keys were copied there.

## Preserved functionality and signing safeguards

Existing Argus screens, original assets, generated IDL, exact amount handling, all instruction builders, alert validation, notification registration and voice decisions are retained. No program, backend or web source changed for this migration. Cancel and Freeze still use wallet signatures and the on-chain program.

The template's sample sign-and-send implementation is not used. The existing pipeline checks devnet, simulates, verifies the intended operation, persists its signed signature before broadcast, sends once with preflight and blocks unknown outcomes across restart. Existing excluded native permissions and dependency patches remain.

## Phantom fee-adjustment fix

Victor's screenshots show wallet approval followed by the old client's changed-transaction rejection. The confirmation includes SetComputeUnitPrice and SetComputeUnitLimit instructions absent from Argus's requested transaction. This supports the fee-adjustment explanation; actual returned phone bytes have not been captured.

[Phantom documents](https://github.com/phantom/docs/blob/master/development-powertools/solana-priority-fees.md) adding priority-fee instructions at signing time for eligible transactions, including Mobile Wallet Adapter. That behavior matches the observed confirmation screen and the reproduced strict-check failure; successful phone completion still needs verification.

The shared validator now accepts only canonical compute-limit/price prefixes while preserving every operation's program, data, ordered accounts, global privileges, signer, fee payer and blockhash. Duplicate, unsupported, account-bearing, noncanonical or late compute instructions are rejected. App-authored budget constraints cannot change. Compute is capped at 1,400,000 units and the priority fee at 100,000 lamports (0.0001 SOL), using rounded-up BigInt arithmetic. Missing limits use the cluster maximum for the fee bound. This cap excludes rent and the base fee.

The exact signed adjusted transaction is re-simulated with signature verification before persistence or broadcast. Program-error mapping uses the actual instruction indices, including wallet budget prefixes. Unsigned, altered and excessive-fee returns still fail closed.

## Validation

- **102/102 tests:** session/account changes, secure-cache failures, intent validation, fee adjustment, mutation/privilege/fee attacks, post-wallet simulation and error-index checks.
- TypeScript, Expo dependency compatibility, preview native prebuild and production Android export pass. Source maps include the actual native wallet-provider entry, router root and alert route; bigint-buffer selects JS and stream-json is absent.
- **8/8 deployed-devnet checks:** create vault, deposit 25 test dUSDC, freeze and verify the balance through an ephemeral local signer that emulates wallet fee additions. This is not a physical Phantom/MWA test. Fixture: `GBZ3f6Ws4QXGpDsf8oa99brgq8t2X2p7k5fhbTc72eCA`. Keys were not saved.
- Build `17d1643a-25a2-4291-a52f-0cda9b0bfe41` was cancelled to include the fee fix. Replacement `bedd44a6-f653-4cb8-b3a2-bd408050d514` finished successfully. [Download 0.1.2](https://expo.dev/artifacts/eas/Lwz-sJLpDmgOHfTguMLvxLJpZCOsVVTly3rsxMZ11a4.apk), 191,552,358 bytes, SHA-256 `0fdb19422682712c15b594732eec9b3416ed24d15ce89847e366225abb469d0f`. ZIP, package/version, previous certificate identity, expected Firebase project, embedded upstream license/revision and excluded permissions all pass. The release is not debuggable and contains all four Android ABIs. Certificate identity extraction is not an independent cryptographic signature attestation. Physical signing/audio/push sign-off remains pending.
- Production dependencies: **8 advisories** (3 high, 5 moderate, no critical), including the template wallet package's dependency paths. Existing JS-only mitigation remains; no clean-audit claim is made.

## Eligibility and remaining device proof

The original Argus mobile code predates this migration. A port cannot retroactively change that history. The submission can accurately say it was **migrated into the official template**, with the evidence above. Only the organizer can decide whether that satisfies “start from.” No organizer message was sent on Victor's behalf.

After installing the replacement APK, retry actual wallet connection/signing and verify notifications, deep links and microphone/audio. Browser and SDK checks do not establish physical device success.

## Later vault-loading follow-up

Victor subsequently completed a real Android MWA creation: transaction `2j1coP1TyMHjhYXDnneWmttKWmaYVLzYvDJ9kCaq36ft6oH2HcARvzoqQtgrk2Guv9yxE7JUCq1nU8xnS4YG6TTY` is finalized at slot 527348138. The remaining loading failure was reproduced in standalone Hermes: Feross Buffer slices lost methods required by Anchor/Borsh. Android now resolves `buffer` imports to the native-safe Buffer already used by QuickCrypto. New creations open their exact account directly, preserve recovery metadata and publish the verified balance before activity finishes. The follow-up passes 109 tests, TypeScript, Expo compatibility, production Android export and an old-fails/new-passes standalone Hermes comparison. See the [follow-up report](../../docs/audits/codex-mobile-vault-loading-2026-11-28.md). Physical replacement-UI, audio and push checks remain distinct from the verified transaction.
