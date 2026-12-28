// Inlines the production build into one HTML file that opens without a server.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const read = (p) => readFileSync(new URL(p, dist), 'utf8');
let html = read('index.html');
let script = '';
html = html.replace(/<script[^>]*src="\.\/(assets\/[^"]+)"[^>]*><\/script>/, (_, p) => {
  script = `<script type="module">${read(p).replace(/<\/script/g, '<\\/script')}</script>`;
  return '';
});
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/(assets\/[^"]+)">/, (_, p) => `<style>${read(p)}</style>`);
html = html.replace('</body>', () => `${script}\n  </body>`);
mkdirSync(new URL('../artifacts/', import.meta.url), { recursive: true });
writeFileSync(new URL('../artifacts/brain-mix.html', import.meta.url), html);
