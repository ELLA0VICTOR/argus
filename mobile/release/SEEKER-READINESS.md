# Seeker track readiness

Updated 2026-11-29 against the qualification text Victor supplied. This is a readiness assessment, not an organizer eligibility decision or a claim that device tests passed.

| Requirement | Evidence and remaining work |
| --- | --- |
| Start from an official template using `npx solana-mobile@latest create` | **Actual migration completed on 2026-11-28.** Official CLI 0.6.0 generated `expo-web3js-wallet`; six source files match pinned upstream revision, and the adapted bootstrap/router/MWA provider now run Argus. See migration/provenance records. The original mobile commit predates the port, so only the organizer can decide whether migration meets “start from.” |
| Native Android app | Implemented in Expo/React Native, with native views, MWA, notifications, SecureStore and WebRTC. It is not a WebView/PWA wrapper. The standalone signed APK is built and Victor has opened it on Android. |
| Working wallet connect and sign | **Victor confirmed Android creation, vault opening/discovery and deposit.** His creation finalized at slot 527348138. The Hermes decoder fix works on his phone. Final polling/restoration fixes pass 113 tests; native voice/background push and remaining signed phone actions still need the final checklist. The earlier Solflare block is not declared cleared. |
| Public repository | Public Argus repository exists. Migration and push integration were pushed as `c6d8c29`. The vault-loading follow-up is tracked separately in the audit/handoff records. |
| Installable APK | **Replacement 0.1.4 / code 5 built and verified**, package `com.argus.vault`; download and hash in `store-listing.json`. Includes the actual migration, fee compatibility fix, Hermes decoder correction, automatic new-vault opening/recovery, quiet polling and cached wallet restoration. Same signing certificate, Firebase configuration and no camera/storage/overlay permissions. This standalone build needs no Metro server; Victor confirmed creation and deposit; final device sign-off remains. |
| Short video showing wallet flow | **Not recorded yet.** Include an actual Android MWA connection and transaction approval, returning to Argus with confirmed devnet receipt. A browser-only theft demo, a simulated preview, or screenshots do not establish this requirement. The supplied rules permit an ordinary Android phone; Seeker ownership is not required. |
| Deployed on devnet/mainnet | Program `4LH7ikNGVVNaemB7eaLGUMbwSBHHqA2hKXTdrfhgD6nh` is deployed on devnet, with hosted Sentinel and real SDK integration receipts. These do not replace a device wallet test. |
| Store readiness bonus | Publisher verified; listing, policies, APK, icon, banner, editorial graphic and four actual Android preview screenshots prepared. Saving details, release upload, approvals and review remain unconfirmed. SKR/Genesis Token extras are optional under the supplied rules. |

## Resolve official-template eligibility first

The official [template repository](https://github.com/solana-mobile/templates) documents the CLI and catalog. An official web3.js/MWA template is the appropriate family to investigate for this existing web3.js/Anchor client; do not casually rewrite its transaction stack to Solana Kit for a submission checkbox.

Victor can ask the organizer:

> Argus is already a native Expo/React Native Android app using Mobile Wallet Adapter and a deployed devnet program. We built its scaffold before seeing the requirement to start with `npx solana-mobile@latest create`. Would a documented migration of the existing app into an official template qualify, or do you require that template to have been the original starting point?

No message has been sent on Victor's behalf. Do not claim an original template lineage that cannot be evidenced. Generating an unused starter beside the app or adding template attribution alone does not establish compliance. If a migration is accepted, actually scaffold the official base, port Argus into it, document the selected template/revision and changes, retain package/EAS/signing identity, rerun verification, and build and phone-test the resulting APK. Eligibility remains the organizer's decision.

**Migration completed later on 2026-11-28:** at Victor's request the app was ported into the official template's runtime architecture. Source validation passes and replacement APK 0.1.2 is built and artifact-verified. See [TEMPLATE-MIGRATION.md](TEMPLATE-MIGRATION.md) for the command, pinned-source verification, actual runtime integration and remaining device/eligibility checks. Do not claim the original Argus scaffold began with that template.

## Device proof to capture

Use a disposable devnet-only wallet. Confirm the wallet is on Solana Devnet. Connect in the installed Argus APK, obtain test funds, create/open a vault, then approve a small test deposit or protective action through MWA. Capture the actual wallet approval and the confirmed Argus result/transaction link. If blocked, capture the wallet's own error, not only Argus's generic failure; fix or resolve the classification before claiming success.

Separately enable alerts in Settings and approve registration. Trigger a genuine monitored withdrawal while Argus is backgrounded, confirm the notification arrives, tap it, and confirm it opens the matching alert. Exercise native voice/microphone and decision-button fallback. Backend webhook checks and notification API validation do not prove phone delivery. A notification does not guarantee that a native call can start while the app is closed; the tap opens Argus first.

## Revised single-video structure: 2:45 target

This supplements `docs/DEMO-SCRIPT.md` for the newly supplied mobile-track rules. One video can serve both submissions, provided the mobile evidence is included. Use the phone's built-in screen recorder; no camera filming a QR code or the presenter is required.

| Time | Actual picture and proof |
| --- | --- |
| 0:00–0:15 | Problem and promise: a stolen owner key should not instantly drain deposited savings. Explain the default delay for large untrusted withdrawals; show devnet/test-token label. |
| 0:15–0:55 | Native Android APK: connect via MWA, approve a real transaction in the wallet, return to Argus and show confirmed receipt. Include clear phone framing and wallet transition, not only an address already connected. |
| 0:55–1:40 | Disposable theft demo: show instant-drain rejection, delayed request, Sentinel signals, actual agent conversation and resulting cancellation/freeze. If using the browser demo for this segment, label it as that separate disposable demonstration. Never imply its public demo decision tool is a real-vault MWA approval. |
| 1:40–2:15 | Phone protection: actual background notification and tap into the matching alert, then the native call/decision fallback. Only use successful captured behavior. If push/audio is not verified, use genuine native protective-action footage and clearly describe the remaining delivery limitation; do not fabricate a push. |
| 2:15–2:35 | Preserved vault balance, on-chain receipt and role boundary: AI can cancel/freeze, never transfer. Briefly show guardian recovery. |
| 2:35–2:45 | Native APK, public repo and live demo links. State devnet/test tokens. |

Trim narration to leave space for real wallet approval and agent audio. Keep the final export below 180 seconds. Do not rush a wallet prompt into unreadability or replace a failed transaction with a successful label. Explain why the phone matters: an actionable guardian alert can reach the owner away from the laptop, and protective actions require the phone wallet's signature.
