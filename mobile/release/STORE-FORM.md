# Solana Mobile listing fields

Prepared 2026-11-28 for the verified publisher's Add a dApp form. Review the public terms/privacy text before submitting. Publisher wallet approval and app review are separate from saving these details.

| Field | Value |
| --- | --- |
| App Name | Argus |
| Package Name | com.argus.vault |
| Subtitle | Your Solana vault. An AI guardian on watch. |
| Publisher wallet | Keep the verified publisher wallet selected in the portal |
| dApp Icon | store-assets/icon-512.png (512×512, opaque) |
| Banner | store-assets/banner-1200x600.png (1200×600, opaque) |
| Previews | Four actual Android screenshots: Home, Send, Activity, Guardians; select Portrait, 9:16 |
| Language | English |
| Countries | Keep All countries if global availability is intended |
| App Website | https://tryargus.vercel.app |
| Support Email | kolevella@gmail.com |
| Contact Email | kolevella@gmail.com |
| Terms of Use | https://tryargus.vercel.app/terms.html |
| Privacy Policy | https://tryargus.vercel.app/privacy.html |
| Editor's Choice | Yes, if interested in editorial consideration; it does not mean selection |

## Editor's Choice

- Headline (37/50 characters): `Time to stop a suspicious withdrawal.`
- Tag (11/12 characters): `AI guardian`
- Graphic: `store-assets/editors-choice-1200x1200.png` (1200 x 1200, opaque PNG). Uses Argus's own painting, logo and bundled fonts; includes the devnet-preview disclosure. Upload this to the Editor's Choice graphic field, separately from the icon, banner and device previews.

## App description

Argus is a self-custodial vault on Solana that adds a cancellable waiting period to large withdrawals. Sentinel watches pending requests and can call in the app when activity looks suspicious. Its AI key can cancel or freeze, never transfer funds. Guardians manage recovery and rule changes, while Android actions use Mobile Wallet Adapter. This preview runs on devnet with test tokens only.

## Files and screenshots

The icon and banner use Argus's existing logo, original painting and bundled fonts. The banner uses the landing-page headline. They are separate from the four previews; do not upload them as app screenshots.

Victor supplied four actual Android screenshots. Select **Portrait** and upload the following files, in order, from `mobile/release/store-assets/previews/`:

1. `01-home.png`
2. `02-send.png`
3. `03-activity.png`
4. `04-guardians.png`

All four are 1350 x 2400 (exactly 9:16), opaque PNGs under 400 KB each. The original 1080 x 2400 screenshots are centered with 135 pixels of plain background on each side. No cropping, resampling or UI edits were applied; decoded source pixels were compared with the saved copies and match exactly. The visible disconnected-preview labels and sample balances are retained. These images show the app's preview, not evidence of completed live wallet transactions. Originals in Downloads are untouched. Existing desktop layout-check images under `.program-check/` are not supplied as device captures.

`scripts/store-screenshots.py` performs the conversion and checks dimensions, file size and pixel equality. `store-assets/preview-manifest.json` records source filenames, output sizes and SHA-256 hashes.

The asset generator is `scripts/store-assets.mjs`. To regenerate, supply a lossless PNG conversion of the original `assets/hero-dawn.webp` using `ARGUS_STORE_ARTWORK_PNG`, or put that conversion in ignored `.program-check/store-painting.png`. The store icon is derived directly from the existing opaque SVG.
