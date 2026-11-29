# Argus submission video production

Final runtime: **157.40 seconds (2:37)**, below the three-minute limit. Export: 1920x1080, 30 fps, H.264 video and AAC audio.

Output: `argus-submission-final.mp4` in this folder (local, gitignored). Narration: **Todd - Clear, Engaging and Educational**, voice `g14YnDYCsy3k7XLlcKlO`, verified model **eleven_v4**. Existing generated narration is reused. Credentials remain outside the repository.

## Final edit

| Window | Scene |
| --- | --- |
| 0:00-0:17 | opening |
| 0:17-0:31 | introduce |
| 0:31-0:44 | attack |
| 0:44-0:52 | guardian |
| 0:52-1:21 | call |
| 1:21-1:35 | proof |
| 1:35-1:57 | mobile |
| 1:57-2:20 | technology |
| 2:20-2:37 | close |

Explanations play over actual landing-page scrolling with a visible cursor and timed original motion overlays. Captions use plain white Inter with a subtle dark outline and shadow, without word highlighting or background boxes. Original Argus artwork and fonts are used.

Victor supplied a 73-second native Android recording. The edit retains 22.40 seconds showing the genuine MWA wallet chooser, Phantom connection, deposit review and approval, then Argus confirmation and the 1,000 dUSDC balance. Loading waits are trimmed. Variable-frame-rate input is normalized before cutting; no wallet approval, warning or transaction state is fabricated. Portrait footage is framed clear of captions.

The web sequence records a real devnet vault holding 12,000 test dUSDC, an instant-drain rejection, a delayed request, an actual ElevenLabs conversation and successful cancellation/freeze. The recorded demo-owner response is a licensed synthetic actor voice passed through the real microphone/WebRTC path. The guardian conversation, recognized decision, client tool and on-chain result are genuine. The call retains its original audio, aligned to its recorded video.

## Qualification coverage

- Project name and description are in the video and README.
- The custom Rust/Anchor program is deployed on Solana devnet at `4LH7ikNGVVNaemB7eaLGUMbwSBHHqA2hKXTdrfhgD6nh`, shown in the README and closing frame.
- Public source, setup instructions, live demo and installable Android APK are linked in `SUBMISSION-COPY.md` and README.
- Actual native Android MWA connection and transaction approval are included. Browser phone layouts do not replace this evidence.
- The app uses the official Solana Mobile template; repository provenance records its use. Organizer acceptance is their decision.
- SDK use is explained: Anchor-generated instructions, web3.js, SPL Token and PDAs, plus native MWA.
- No SKR, Genesis Token, delivered background push, completed store approval or universal protection is claimed.

## Evidence and boundaries

The Ansem context is a reported drain, attributed to Bitquery's investigation: https://bitquery.io/investigations/ansem-solana-wallet-drain . It does not establish how the key was lost or claim Argus was tested against that incident.

Protection applies to tokens deposited in the vault. The allowance and existing trusted destinations can remain instant. The AI key only cancels/freezes; guardians govern recovery and rule changes. The program remains upgradeable for the hackathon. Firecrawl is implemented and configured; a lookup with no matches is unknown, not proof of safety.

Raw captures, audio and browser profiles remain in ignored `mobile/.program-check/video/`, outside `docs/audits/`. Generated video is kept out of Git. Review and upload the final MP4, then submit its public viewing URL before 08:00 WAT on 2026-11-29.

Final timing adjustment: shortened the hold after the Android balance appears by 1.63 seconds, preserving the real confirmation and making the next narrated section begin sooner.
