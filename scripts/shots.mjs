// Zrzuty i kontrola układu (Playwright).
// Użycie: node scripts/shots.mjs <adres> <katalog> [etykieta] [--proto]
//   --proto: adres to prototyp (index.html) – stan ustawiany klikaniem po jego DOM.
// Dla każdej szerokości i motywu robi zrzuty stanów i sprawdza przewijanie w bok oraz nachodzenie elementów.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [, , url, outDir, label = 'app', ...flags] = process.argv;
const proto = flags.includes('--proto');
const widths = (flags.find((f) => f.startsWith('--w='))?.slice(4) || '390,1280').split(',').map(Number);
const states = (flags.find((f) => f.startsWith('--s='))?.slice(4) || 'audio,tekst,wers,endless,rules,stats').split(',');
const themes = ['light', 'dark'];
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const problems = [];

async function go(page, state) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const click = async (text) => {
    await page.getByRole('button', { name: text, exact: true }).first().click();
    await page.waitForTimeout(350);
  };
  if (state === 'tekst') await click('Tekst');
  if (state === 'wers') await click('Dokończ wers');
  if (state === 'endless') await click('Bez końca');
  if (state === 'rules') await click('zasady');
  if (state === 'stats') await click('wyniki');
  await page.waitForTimeout(400);
}

/** Szuka przewijania w bok i elementów wychodzących poza ekran. */
async function checkLayout(page) {
  return page.evaluate(() => {
    const out = [];
    const W = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > W) out.push(`scrollWidth ${document.documentElement.scrollWidth} > ${W}`);
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.position === 'fixed') continue;
      if (r.right > W + 0.5 || r.left < -0.5) {
        // pomijamy elementy przycięte przez rodzica z overflow
        let p = el.parentElement, clipped = false;
        while (p && p !== document.body) {
          const pc = getComputedStyle(p);
          if (pc.overflowX !== 'visible' && pc.overflowX !== 'clip' || pc.overflow === 'hidden') { clipped = true; break; }
          p = p.parentElement;
        }
        if (!clipped) out.push(`poza ekranem: <${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}"> ${Math.round(r.left)}–${Math.round(r.right)}`);
      }
    }
    // nachodzenie tekstu: sąsiednie elementy z tekstem w tym samym kontenerze flex
    for (const el of document.querySelectorAll('button, b, span, small, h2, p, a')) {
      const sib = el.nextElementSibling;
      if (!sib || !el.textContent.trim() || !sib.textContent.trim()) continue;
      const a = el.getBoundingClientRect(), b = sib.getBoundingClientRect();
      if (!a.width || !b.width) continue;
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 1 && oy > 1 && getComputedStyle(sib).position !== 'absolute' && getComputedStyle(el).position !== 'absolute')
        out.push(`nachodzi: "${el.textContent.trim().slice(0, 20)}" / "${sib.textContent.trim().slice(0, 20)}"`);
    }
    return out;
  });
}

for (const theme of themes) {
  for (const w of widths) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: w < 600 ? 844 : 900 },
      colorScheme: theme,
      deviceScaleFactor: w < 600 ? 2 : 1,
    });
    const page = await ctx.newPage();
    for (const st of states) {
      await go(page, st);
      const file = path.join(outDir, `${label}-${st}-${w}-${theme}.png`);
      await page.screenshot({ path: file, fullPage: !['rules', 'stats'].includes(st) });
      const p = await checkLayout(page);
      if (p.length) problems.push(`${label} ${st} ${w}px ${theme}:\n  ` + [...new Set(p)].slice(0, 12).join('\n  '));
    }
    await ctx.close();
  }
}
await browser.close();
console.log(problems.length ? problems.join('\n') : 'Układ OK: brak przewijania w bok i nachodzenia.');
