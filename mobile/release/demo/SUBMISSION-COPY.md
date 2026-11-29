# Argus — submission copy

**Short description:** A self-custodial Solana vault that gives large, untrusted withdrawals a cancellable waiting period, with an AI guardian that can call, cancel or freeze—but never spend your funds.

**Video title:** Argus — A stolen key shouldn't mean instant loss | Solana devnet demo

## Description to accompany the video

Argus combines a custom Rust/Anchor program, a web app and a native Android app. Large withdrawals to untrusted destinations wait 24 hours by default; the owner or guardians can cancel during that wait. Sentinel watches on-chain activity and an ElevenLabs guardian call makes suspicious activity actionable. The restricted AI key can cancel or freeze, never transfer funds or vote.

The video demonstrates an actual disposable devnet vault, an instant-drain rejection, a real delayed request and a real voice-tool cancellation/freeze. Its demo-owner response is a licensed synthetic actor voice sent through the live microphone/WebRTC path. The Android segment must show genuine Mobile Wallet Adapter connection, wallet approval and return to the confirmed vault; it is separate from the disposable web demo.

- Live app: https://tryargus.vercel.app/
- Try the theft demo: https://tryargus.vercel.app/demo
- Public source and setup: https://github.com/ELLA0VICTOR/argus
- Installable standalone Android APK: https://expo.dev/artifacts/eas/vO4RzHWAJkDHioIGkHoRwNLn5PKdeyGfROtAmu5q-XY.apk
- Rust/Anchor program, deployed on Solana devnet: `4LH7ikNGVVNaemB7eaLGUMbwSBHHqA2hKXTdrfhgD6nh`
- Program Explorer: https://explorer.solana.com/address/4LH7ikNGVVNaemB7eaLGUMbwSBHHqA2hKXTdrfhgD6nh?cluster=devnet

Implemented stack: Anchor-generated builders/decoders, Solana web3.js, SPL Token, vault PDAs and guardian governance; native React Native/Expo with the official Solana Mobile template and MWA; Sentinel, Helius events and Postgres; ElevenLabs voice; Firecrawl exact-address public-report enrichment. No-match search results are unknown, not proof of safety.

Narration: Todd — Clear, Engaging and Educational, generated with Eleven v4. Original Argus graphics and product captures. Ansem context is attributed to the reported wallet-drain investigation at https://bitquery.io/investigations/ansem-solana-wallet-drain; the chain does not establish how the key was compromised, and this is not a claim that Argus was tested against that incident.

This is a devnet demonstration with test tokens and disposable demonstration keys. Protection applies to assets deposited in the vault. Spending within the allowance or to existing trusted destinations can remain instant. The program remains upgradeable for the hackathon. No claim of universal protection, third-party certification or completed dApp Store approval is made.

## Final handoff checklist

- [x] Project name, description and deployed Rust program address in README.
- [x] Public repository, setup instructions, live demo and current APK link.
- [x] Real web attack/call/cancel/freeze footage captured.
- [x] Todd / Eleven v4 narration generated.
- [x] Genuine Android MWA recording incorporated and reviewed.
- [x] Final MP4 verified below 180 seconds, 1080p, audible dialogue and readable captions.
- [ ] Victor reviews the finished export and uploads/submits the video URL before 08:00 WAT on 2026-11-29.

Only mark the remaining boxes after the actual files/results exist.

Final local video: `argus-submission-final.mp4` (2:37.41, 1920x1080, 30 fps, about 31.3 MB). Optional upload captions: `argus-submission-captions.srt`. Full video/audio decode passes; audio peak is -1.4 dBFS. The video still needs uploading to obtain the submission viewing URL.
