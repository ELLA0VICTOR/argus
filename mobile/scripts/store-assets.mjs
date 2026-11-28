import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = `${root}/release/store-assets`;
mkdirSync(output, { recursive: true });
// Resize Argus's own opaque vector icon, preserving its existing mark.
const icon = new Resvg(readFileSync(`${root}/assets/icon.svg`, 'utf8'), { fitTo: { mode: 'width', value: 512 } }).render();
writeFileSync(`${output}/icon-512.png`, icon.asPng());

// resvg does not decode WebP. Supply a lossless PNG conversion of the same
// original painting in this ignored path (or via the environment override).
const painting = readFileSync(process.env.ARGUS_STORE_ARTWORK_PNG ?? `${root}/.program-check/store-painting.png`).toString('base64');
const mark = `<path d="M20 4.5 L35.5 34.5 H4.5 Z" stroke="white" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
<path d="M11 24.5 Q20 16.5 29 24.5 Q20 32.5 11 24.5 Z" stroke="white" stroke-width="2.1" stroke-linejoin="round"/><circle cx="20" cy="24.5" r="3" fill="white"/>`;
const banner = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600" fill="none">
<rect width="1200" height="600" fill="#8498b9"/>
<image href="data:image/png;base64,${painting}" width="1200" height="600" preserveAspectRatio="xMidYMid slice"/>
<rect width="1200" height="600" fill="#102953" fill-opacity=".22"/>
<g transform="translate(80 58) scale(1.7)">${mark}</g>
<text x="160" y="110" font-family="Inter" font-weight="600" font-size="44" letter-spacing="-1" fill="white">Argus</text>
<text x="80" y="266" font-family="EB Garamond" font-weight="500" font-size="82" letter-spacing="-1.3" fill="white">Crypto has no undo.</text>
<text x="80" y="350" font-family="EB Garamond" font-weight="500" font-size="82" letter-spacing="-1.3" fill="white">Argus gives it 24 hours.</text>
<text x="84" y="415" font-family="Inter" font-size="25" fill="white">A self-custodial Solana vault. An AI guardian on watch.</text>
<text x="1116" y="92" text-anchor="end" font-family="Inter" font-size="16" fill="white" fill-opacity=".9">DEVNET PREVIEW · TEST TOKENS ONLY</text>
</svg>`;
const fonts = [
  `${root}/node_modules/@expo-google-fonts/eb-garamond/500Medium/EBGaramond_500Medium.ttf`,
  `${root}/node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf`,
  `${root}/node_modules/@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf`,
];
writeFileSync(`${output}/banner-1200x600.png`, new Resvg(banner, { font: { fontFiles: fonts, loadSystemFonts: false } }).render().asPng());
console.log('Created 512×512 opaque icon and 1200×600 banner using Argus artwork and fonts.');

// Editorial artwork, separate from the actual device screenshots.
const editorial = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200" fill="none">
<rect width="1200" height="1200" fill="#f7f8fc"/>
<image href="data:image/png;base64,${painting}" width="1200" height="1200" preserveAspectRatio="xMidYMid slice"/>
<rect width="1200" height="1200" fill="#102953" fill-opacity=".24"/>
<g transform="translate(84 84) scale(2.3)">${mark}</g>
<text x="194" y="156" font-family="Inter" font-weight="600" font-size="62" letter-spacing="-1.5" fill="white">Argus</text>
<text x="88" y="240" font-family="Inter" font-size="28" fill="white">A self-custodial Solana vault.</text>
<rect x="72" y="536" width="1056" height="564" rx="44" fill="#ffffff" fill-opacity=".97"/>
<text x="120" y="616" font-family="Inter" font-weight="600" font-size="21" letter-spacing="2" fill="#2563eb">AN AI GUARDIAN ON WATCH</text>
<text x="116" y="730" font-family="EB Garamond" font-weight="500" font-size="96" letter-spacing="-1.8" fill="#191c23">Crypto has no undo.</text>
<text x="116" y="830" font-family="EB Garamond" font-weight="500" font-size="96" letter-spacing="-1.8" fill="#191c23">Argus gives it</text>
<text x="116" y="930" font-family="EB Garamond" font-weight="500" font-size="96" letter-spacing="-1.8" fill="#2563eb">24 hours.</text>
<text x="120" y="986" font-family="Inter" font-size="28" fill="#626b7a">A default wait for large withdrawals.</text>
<text x="120" y="1044" font-family="Inter" font-weight="600" font-size="27" fill="#191c23">AI can cancel or freeze. Never move funds.</text>
<text x="600" y="1154" text-anchor="middle" font-family="Inter" font-weight="600" font-size="18" letter-spacing="1.4" fill="white">DEVNET PREVIEW · TEST TOKENS ONLY</text>
</svg>`;
writeFileSync(`${output}/editors-choice-1200x1200.png`, new Resvg(editorial, { font: { fontFiles: fonts, loadSystemFonts: false } }).render().asPng());
console.log('Created 1200×1200 editorial graphic using the same Argus artwork.');
