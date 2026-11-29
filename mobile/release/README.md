# Android release handoff

The standalone preview is built, but an APK download is separate from a Solana dApp Store listing. Store submission publishes it for installation through the Solana Mobile store and requires the publisher's account and wallet approvals.

**Current APK: 0.1.4 / code 5**, [download](https://expo.dev/artifacts/eas/vO4RzHWAJkDHioIGkHoRwNLn5PKdeyGfROtAmu5q-XY.apk), SHA-256 `d29a0b7ed3e245600f70085acc3581b3e8870f4f7639774f8cc2484a736eae4e`. This replaces 0.1.3, fixes intrusive polling and restores securely cached wallet/vault context, and retains Hermes decoding, automatic new-vault opening and the [official-template migration](TEMPLATE-MIGRATION.md) and bounded Phantom fee-adjustment handling. Package/signing identity is unchanged; the downloaded APK's integrity, Firebase, license and permissions are verified. Install/update and complete the actual phone wallet/audio/push checks before release submission. The existing screenshots still show the retained native UI's labelled preview.

The website APK link is updated to this final artifact. `update-web-apk.patch` records that applied URL change. Victor requested the narrow Sentinel deployment repair and final web/mobile verification; no program or financial-rule changes were made. Final phone checks are in [FINAL-PHONE-CHECK.md](FINAL-PHONE-CHECK.md).

Prepared: `store-listing.json`, icons in `../assets/`, a public privacy disclosure at `/privacy.html`, and the domain/package certificate association at `/.well-known/assetlinks.json`. These are drafts to review, not a submitted or approved listing. Use actual screenshots from the tested APK; do not label browser renders as native screenshots.

**Store form prepared:** publisher verification is complete. Copy-ready fields are in [STORE-FORM.md](STORE-FORM.md), with a 43-character subtitle and the owner-approved support/contact email `kolevella@gmail.com`. Upload `store-assets/icon-512.png` and `store-assets/banner-1200x600.png`; dimensions, opacity and file sizes are verified. Public Terms of Use and Privacy Policy are available at `/terms.html` and `/privacy.html` and linked from the website. Review those pages before store submission. Four actual Android screenshots supplied by Victor are prepared in [store-assets/previews/](store-assets/previews/), ordered Home, Send, Activity, Guardians. Each is exactly 9:16 (1350 x 2400) and under 400 KB, with the original image pixels and preview labels preserved. Select Portrait in the portal. App details/release submission is not yet confirmed.

## Firebase/Expo setup

1. In Firebase Console create/select Argus, add Android app `com.argus.vault`, and download `google-services.json` to `mobile/google-services.json` (gitignored).
2. In Project settings → Service accounts, generate the Firebase Admin SDK JSON key. Keep it outside the repo. Follow [Expo's FCM v1 setup](https://docs.expo.dev/push-notifications/fcm-credentials/) to upload it to the Argus EAS project's Android push credentials. The private service-account key belongs in EAS, never the APK or chat.
3. Supply the application config as the EAS `GOOGLE_SERVICES_JSON` file environment variable, or use the ignored local file with the dynamic app configuration. Rebuild the preview APK. The previous APK cannot gain missing native Firebase configuration through a JavaScript reload. **Completed on 2026-11-28:** Argus Firebase project `argus-e3ada`, application config uploaded to all three EAS environments, FCM v1 key assigned, OAuth/FCM validate-only authorization checked. No real device was notified by that check.
4. In Argus Settings, enable alerts and approve the exact registration message. Check delivery with the app active, backgrounded and closed. Test removal and account changes. Android may delay notifications, and a force-stopped app can require reopening.

Sentinel must also receive chain activity when nobody has the app open. **Verified on 2026-11-28:** the existing Helius raw-devnet webhook is active, monitors the Argus program and reaches the hosted authenticated route. A long-lived server can also use the watch loop. The first notification retry is scheduled within the request lifetime. Further retries/receipts can be drained with authenticated `POST /internal/push/drain` using a worker bearer secret; its GET form is a daily Vercel cleanup using `CRON_SECRET`. That secret is configured in Vercel. Daily cleanup is not the real-time detection trigger. Never put worker secrets in the app.

## Store submission

Use the current [Solana Mobile publisher portal](https://publish.solanamobile.com/) and [publishing tools](https://github.com/solana-mobile/dapp-publishing). Create the publisher/app, provide its real support contact, review the listing/privacy text, upload the tested signed APK and actual screenshots, and complete the wallet approvals. Do not claim submission before the portal accepts it. Keep the Android signing key stable and increment version code for subsequent releases.

## Solflare review

Victor reported an explicit “Scam site detected” transaction block. Do not bypass it or rename the domain to evade it. The missing domain/Android association has been supplied with the actual APK signing certificate; this improves identity verification but does not guarantee removal of a reputation block. If the block persists after publication, use official Solflare support and the public review packet in `docs/audits/codex-solflare-review-2026-11-28.md`.
