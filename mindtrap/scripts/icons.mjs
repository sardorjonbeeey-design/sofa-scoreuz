// Renders the Trap Core emblem into Android launcher icons.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const res = new URL('../android/app/src/main/res/', import.meta.url).pathname;
const emblem = '<path d="M50 6 88 28v44L50 94 12 72V28Z" fill="none" stroke="#C7F464" stroke-width="7" stroke-linejoin="round"/><path d="M50 6v24M88 72 66 60M12 72l22-12" stroke="#C7F464" stroke-width="7"/><path d="M50 32 68 50 50 68 32 50Z" fill="#55D6E8"/>';
const svg = (size, scale, bg) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="display:block">${bg}<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${emblem}</g></svg>`;
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(file, size, scale, bg) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0">${svg(size, scale, bg)}</body>`);
  await page.screenshot({ path: file, omitBackground: true });
}
for (const [dpi, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await render(`${res}mipmap-${dpi}/ic_launcher.png`, 48 * k, 0.72, '<rect width="100" height="100" rx="22" fill="#0B1020"/>');
  await render(`${res}mipmap-${dpi}/ic_launcher_round.png`, 48 * k, 0.66, '<circle cx="50" cy="50" r="50" fill="#0B1020"/>');
  await render(`${res}mipmap-${dpi}/ic_launcher_foreground.png`, 108 * k, 0.55, '');
}
await browser.close();
