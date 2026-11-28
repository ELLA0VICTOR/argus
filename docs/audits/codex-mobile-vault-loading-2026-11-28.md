# Mobile vault loading follow-up — 2026-11-28

Scope: the real Android wallet transaction reported by Victor, discovery and the post-creation UI. This is a mobile regression review, not another independent program audit.

## Verified incident

The supplied transaction [`2j1co…6TTY`](https://explorer.solana.com/tx/2j1coP1TyMHjhYXDnneWmttKWmaYVLzYvDJ9kCaq36ft6oH2HcARvzoqQtgrk2Guv9yxE7JUCq1nU8xnS4YG6TTY?cluster=devnet) is finalized, with no transaction error, at slot **527348138**. It initializes vault `3hUanCjZh5VdKuTAWsQFwTgLrr4uozVF9en4GAT8QxzS` for owner `C6S3zxrCaqBhsy5wz3X2FJVoUtbwiowx9JU6L6rp6LiY`. The owner differs from the earlier manually supplied address. A hosted-RPC scan finds this vault, and generated-IDL decoding reads its zero balance and six token decimals. This transaction is evidence that the installed native MWA/sign/broadcast path succeeded; it does not establish that the old Android loading UI worked.

## M-VIEW-1 — Hermes Buffer slices break account decoding and discovery (medium, fixed)

Locations after correction: `mobile/metro.config.cjs:8`, `mobile/src/program/client.ts:82`, `mobile/src/program/read.ts:9`.

The previous mobile bundle imported Feross Buffer through `buffer`, while QuickCrypto installed a separate native-safe global Buffer. On Hermes, inherited TypedArray `subarray()` can return a plain Uint8Array. Discovery called `.equals()` on that result; Anchor/Borsh account decoding also expects Buffer methods after slicing. Desktop V8 tests did not expose the incompatibility. A successful creation could therefore be followed by failed discovery and failed account rendering, leaving the user on setup. No on-chain fund-movement or authorization bypass was found in this issue.

The Android Metro resolver now supplies `@craftzdog/react-native-buffer` consistently to web3.js, Anchor and application imports. Incoming account bytes are normalized with that Buffer. Discriminator checks compare bytes without depending on slice methods. Anchor still owns every account layout; owner/PDA/bump/version checks are retained.

Reproduction: `npm run check:hermes`, with `ARGUS_HERMES_BIN` pointing to an official standalone Hermes runtime. It encodes a valid vault through the actual IDL and compares two offline decoder bundles. The old Buffer fails inside Borsh decoding; the native-safe Buffer decodes the same data and its u64 correctly. Standalone VM **v0.13.0** is a runtime regression check, not the shipped phone's exact engine or a hardware test. Old-VM class/loop transformations are applied to the harness only. The production Android source map independently confirms native-safe Buffer is present and `node_modules/buffer/index.js` is absent.

## M-VIEW-2 — completed creation has no durable opening path (medium, fixed)

Locations: `mobile/src/program/transactions.ts:16`, `mobile/src/program/transactions.ts:62`, `mobile/src/domain/knownVaults.ts`, `mobile/src/screens/LiveApp.tsx:183`, `mobile/src/screens/LiveApp.tsx:329`.

A confirmed creation previously waited for the entire account/activity read before showing the vault. Failed reads left setup visible; confirmation could disappear after six seconds, and retry discovery could provide no visible result. A user could reasonably create another vault while trying to find the first one.

Creation now persists the intended wallet, exact IDL-derived vault address and action with the signed transaction before broadcast. Confirmation opens that address directly and stores a bounded wallet-specific discovery hint. Restart recovery retains confirmed creation metadata; hints remain subject to on-chain account validation and cannot replace pending-transaction records. A dedicated opening/retry screen replaces the creation form while recovering that creation. Discovery has explicit pending, found, empty and unavailable states. Notices from a previous connected wallet are cleared/filtered.

`mobile/src/program/read.ts:12` publishes the verified account, token precision and actual balance before the slower activity scan. Failed activity reads preserve the real core view. Unloaded lists are marked as loading/unavailable, never presented as proven empty. Sending waits for complete details. The app continues to require a real confirmed signature; a locally saved address never creates a success result.

## Validation and limits

- **109/109 tests pass**, including plain Uint8Array account input, progressive loading, failed activity reads, signed creation metadata, restart restoration, wallet separation, bounded hints and corrupt hint repair.
- TypeScript, Expo dependency compatibility and production Android Hermes export pass.
- Standalone Hermes demonstrates old-decoder failure and corrected-decoder success against the same generated-IDL fixture.
- Read-only hosted-devnet discovery and complete decoding pass for Victor's actual created vault. No second vault or transfer was created for this investigation.
- Physical verification of the replacement loading UI, native audio and background push remains outstanding. Do not describe this as a bug-free or fully phone-tested release.

Build output, standalone Hermes executable, generated JavaScript, downloaded APK and signed build-log URLs stay under ignored `mobile/.program-check/` or `mobile/dist/`, outside this report directory.

## Replacement artifact

Build `540eaf93-8d8b-4cd5-bd94-0f8dacf8731b` finished. [Install Argus 0.1.3 / code 4](https://expo.dev/artifacts/eas/1NSOVBsu0yfR09xY7wdnpP1HJwtk49IfLGPz6lEtGrg.apk), 191,539,318 bytes, SHA-256 `a184bfcf7e1120866a8d42983a8e47a8dc9867efd6a878df07d9d828900a207b`. Downloaded APK ZIP integrity, package/version, embedded Hermes bundle, Firebase project, upstream license/revision, four ABIs and excluded permissions pass. Signing-certificate identity matches the prior APK (`75:52:22:B0:65:B8:52:56:23:FA:EF:5B:AF:C8:55:C5:AE:FF:AA:54:A4:E3:3C:D4:DC:47:DB:19:53:36:89:01`); certificate extraction is not an independent cryptographic signature attestation. Install over the existing app and reconnect the creating wallet to open the existing vault; verify the new loading UI on the actual phone. The website still links its old artifact; `mobile/release/update-web-apk.patch` contains the proposed replacement URL and is not applied/deployed by this mobile-only change.
