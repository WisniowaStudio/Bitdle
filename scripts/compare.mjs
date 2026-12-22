// Skleja zrzuty prototypu i aplikacji obok siebie: node scripts/compare.mjs <katalog-zrzutów> <katalog-wyjściowy> [filtr]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [, , dir, out, filter = ''] = process.argv;
fs.mkdirSync(out, { recursive: true });
const files = fs.readdirSync(dir).filter((f) => f.startsWith('app-') && f.includes(filter));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
for (const f of files) {
  const p = path.join(dir, f.replace(/^app-/, 'proto-'));
  const hasProto = fs.existsSync(p);
  const img = (src, cap) =>
    `<figure><figcaption>${cap}</figcaption><img src="data:image/png;base64,${fs.readFileSync(src).toString("base64")}"></figure>`;
  await page.setContent(
    `<style>body{margin:0;display:flex;gap:24px;padding:16px;background:#888;font:600 18px system-ui;align-items:flex-start;width:max-content}figure{margin:0}figcaption{margin-bottom:8px;color:#fff}img{display:block;max-width:${f.includes('-1280-') || f.includes('-768-') ? 1280 : 400}px}</style>` +
      (hasProto ? img(p, 'prototyp') : '') +
      img(path.join(dir, f), 'aplikacja'),
  );
  await page.waitForLoadState('load');
  await page.screenshot({ path: path.join(out, f.replace(/^app-/, '')), fullPage: true });
}
await browser.close();
console.log(`${files.length} porównań w ${out}`);
