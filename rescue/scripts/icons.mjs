// Renders Pip into the Android launcher icons.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const res = new URL('../android/app/src/main/res/', import.meta.url).pathname;
const pip = `<path d="M10 76Q50 66 90 70" fill="none" stroke="#2b1d4a" stroke-width="12" stroke-linecap="round"/><path d="M10 76Q50 66 90 70" fill="none" stroke="#ff4fa0" stroke-width="7" stroke-linecap="round"/>
<circle cx="50" cy="46" r="24" fill="#ffd23f" stroke="#2b1d4a" stroke-width="3.5"/><path d="M50 22q-2-9 4-12" fill="none" stroke="#2b1d4a" stroke-width="3"/><ellipse cx="63" cy="12" rx="10" ry="6" fill="#66d84f" stroke="#2b1d4a" stroke-width="2.5" transform="rotate(-25 63 12)"/>
<g fill="#fff"><circle cx="41" cy="43" r="7.5"/><circle cx="59" cy="43" r="7.5"/></g><g fill="#2b1d4a"><circle cx="43" cy="44" r="4.5"/><circle cx="61" cy="44" r="4.5"/><path d="M41 56q9 11 18 0z"/></g><g fill="#fff"><circle cx="44.5" cy="42" r="1.7"/><circle cx="62.5" cy="42" r="1.7"/></g>`;
const svg = (size, scale, bg) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="display:block">${bg}<g transform="translate(50 50) scale(${scale}) translate(-50 -47)">${pip}</g></svg>`;
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(file, size, scale, bg) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0">${svg(size, scale, bg)}</body>`);
  await page.screenshot({ path: file, omitBackground: true });
}
for (const [dpi, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await render(`${res}mipmap-${dpi}/ic_launcher.png`, 48 * k, 0.92, '<rect width="100" height="100" rx="22" fill="#59c2ff"/>');
  await render(`${res}mipmap-${dpi}/ic_launcher_round.png`, 48 * k, 0.84, '<circle cx="50" cy="50" r="50" fill="#59c2ff"/>');
  await render(`${res}mipmap-${dpi}/ic_launcher_foreground.png`, 108 * k, 0.62, '');
}
await browser.close();
