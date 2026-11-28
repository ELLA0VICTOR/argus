# Solflare block: investigation and review packet

Victor reports the native Android vault-creation flow displayed: “Scam site detected … blocked the transaction to protect assets … funds are safe.” This is an explicit block, not merely an unverified-token notice. Its provider/reason has not been established. No bypass, alternate identity or disable-protection instruction is proposed.

## Verified issue corrected

The identity supplied in `mobile/src/services/wallet.ts` is `https://tryargus.vercel.app`. A GET of its `/.well-known/assetlinks.json` returned HTML on 2026-11-28: the SPA fallback, not a domain/app association. The [MWA specification](https://solana-mobile.github.io/mobile-wallet-adapter/spec/spec.html#dapp-identity-verification) requires Android package/certificate association for native identity verification.

Added `app/public/.well-known/assetlinks.json` for `com.argus.vault`, using the certificate SHA-256 extracted from APK v2 signing data and independently decoded with OpenSSL:

`75:52:22:B0:65:B8:52:56:23:FA:EF:5B:AF:C8:55:C5:AE:FF:AA:54:A4:E3:3C:D4:DC:47:DB:19:53:36:89:01`

The public icon is now supplied in MWA identity. Publication and a wallet retry are still required. The missing association is a verified configuration defect, **not proof that it caused this exact scam block**. Extracting the certificate does not independently attest the APK signature or the wallet's threat classification.

**Publication update:** the association is now live with HTTP 200/application-json, and Google's Digital Asset Links API returns `linked:true` for the package/certificate. New APK 0.1.1/code 2 is build `f8e2cc60-b91d-4ab8-b090-9395386a4b94`, SHA-256 `e8b6e60f4a6363250505290e2da221f754a817b3e52f293c5ffc100f5ad599b1`. The certificate is unchanged. The wallet block itself still needs a phone retry and official review if it persists.

## Public details for official support

- Site/identity: https://tryargus.vercel.app
- Native package: `com.argus.vault`
- Chain: Solana **devnet**, test tokens only.
- Program: `4LH7ikNGVVNaemB7eaLGUMbwSBHHqA2hKXTdrfhgD6nh`.
- APK build: `0fa26674-a2b1-4508-b04e-1710ec2677d9`.
- APK SHA-256: `e48ce032f6a3cfbe5bd8d661577e33fcba03d0c2a6a06d645dea51caec4936fb`.
- Source: https://github.com/ELLA0VICTOR/argus
- Trigger reported: connecting a new Solflare wallet, then creating an Argus vault.
- Normal transactions are constructed from the generated Anchor IDL, simulated, and checked against the exact message returned by MWA. User seed phrases/private keys are never requested. The separate theft demo deliberately exposes only its newly generated disposable devnet owner key, with no connected-wallet authorization.
- Internal source/integration review is documented in `codex-mobile-final.md`; physical MWA approval remains unverified because of the block. The program is upgradeable and has no third-party certification.

## Suggested support message (not sent)

“We maintain Argus, a devnet-only Solana vault protection hackathon app. Solflare blocked vault creation from our native Android app with ‘Scam site detected.’ Could you review the domain/program classification and tell us the specific reason? Our identity is https://tryargus.vercel.app, Android package com.argus.vault, program 4LH7ikNGVVNaemB7eaLGUMbwSBHHqA2hKXTdrfhgD6nh. We have corrected the domain/package certificate association. The demo's displayed key is disposable devnet-only; the app never asks for a user's recovery phrase. We can provide the APK hash, certificate fingerprint, source and reproduction steps. We are not asking users to bypass the block.”

Use [Solflare's official Help Center](https://help.solflare.com/en/) or the support entry in the installed wallet. No report has been sent on Victor's behalf. Do not send seeds, private keys or service credentials. Do not call the classification a confirmed false positive until the source/reason has been reviewed.
