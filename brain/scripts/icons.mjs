// Renders the tile mark into the Android launcher icons.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const res = new URL('../android/app/src/main/res/', import.meta.url).pathname;
const pip = `<rect x="20" y="17" width="18" height="18" rx="5" fill="#4fe3c1"/><rect x="41" y="17" width="18" height="18" rx="5" fill="#4fe3c1"/><rect x="62" y="17" width="18" height="18" rx="5" fill="#ffb547"/><rect x="20" y="38" width="18" height="18" rx="5" fill="#5aa9ff"/><rect x="41" y="38" width="18" height="18" rx="5" fill="#4fe3c1"/><rect x="62" y="38" width="18" height="18" rx="5" fill="#ff5d8f"/><rect x="20" y="59" width="18" height="18" rx="5" fill="#b88cff"/><rect x="41" y="59" width="18" height="18" rx="5" fill="#4fe3c1"/><rect x="62" y="59" width="18" height="18" rx="5" fill="#4fe3c1"/>`;
const svg = (size, scale, bg) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="display:block">${bg}<g transform="translate(50 50) scale(${scale}) translate(-50 -47)">${pip}</g></svg>`;
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(file, size, scale, bg) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0">${svg(size, scale, bg)}</body>`);
  await page.screenshot({ path: file, omitBackground: true });
}
for (const [dpi, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await render(`${res}mipmap-${dpi}/ic_launcher.png`, 48 * k, 0.92, '<rect width="100" height="100" rx="22" fill="#0f1226"/>');
  await render(`${res}mipmap-${dpi}/ic_launcher_round.png`, 48 * k, 0.84, '<circle cx="50" cy="50" r="50" fill="#0f1226"/>');
  await render(`${res}mipmap-${dpi}/ic_launcher_foreground.png`, 108 * k, 0.62, '');
}
await browser.close();
