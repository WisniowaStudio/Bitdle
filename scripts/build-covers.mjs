// Buduje data/covers.json: albumy, EP-ki i single do trybu Okładka.
// Zapisujemy tylko id i dane wydań. Same okładki gra ładuje z Deezera w przeglądarce.
// Trudność = liczba fanów wydania na Deezerze (od najpopularniejszych).
import { readFileSync, writeFileSync } from 'node:fs';

const API = 'https://api.deezer.com';
const cfg = JSON.parse(readFileSync(new URL('../config/artists.json', import.meta.url), 'utf8'));
const norm = (s) =>
  (s || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '').replace(/\b(feat|ft)\b.*$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const banned = new Set(cfg.banned.map(norm));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path) {
  for (let i = 0; i < 5; i++) {
    await sleep(130); // limit Deezera: 50 zapytań / 5 s
    const res = await fetch(API + path).catch(() => null);
    const j = res ? await res.json().catch(() => null) : null;
    if (j && !j.error) return j;
    await sleep(2000 * (i + 1));
  }
  throw new Error('Deezer nie odpowiada: ' + path);
}

const clean = (t) =>
  t.replace(/\s*[([](feat|ft|deluxe|bonus)\.?[^)\]]*[)\]]/gi, '').replace(/\s*:\s*CD\s*\d+$/i, '').replace(/\s+/g, ' ').trim();
const SKIP = /instrumental|acapella|sped up|slowed|karaoke|skit/i;

const base = [];
const ids = new Set();
for (const name of cfg.artists) {
  const r = await get(`/search/artist?q=${encodeURIComponent(name)}&limit=10`);
  const a = r.data.find((x) => norm(x.name) === norm(name));
  if (!a) throw new Error('Nie znaleziono wykonawcy: ' + name);
  base.push(a);
  for (let next = `/artist/${a.id}/albums?limit=100`; next; ) {
    const j = await get(next);
    for (const al of j.data) if (al.record_type !== 'compile') ids.add(al.id);
    next = j.next ? j.next.replace(API, '') : null;
  }
}

const out = new Map();
for (const id of ids) {
  const al = await get(`/album/${id}`);
  const main = al.artist?.name || '';
  if (banned.has(norm(main)) || SKIP.test(al.title)) continue; // zasada Taco
  const people = new Set([norm(main), ...(al.contributors || []).map((c) => norm(c.name))]);
  const artists = base.filter((b) => people.has(norm(b.name))).map((b) => b.name);
  if (!artists.length) continue;
  const title = clean(al.title);
  const key = norm(title) || title;
  const type = al.record_type === 'single' ? 'single' : 'album';
  const c = { cover: al.id, title, artist: main, artists, type, year: Number((al.release_date || '').slice(0, 4)) || undefined, fans: al.fans || 0 };
  const prev = out.get(key);
  // ten sam tytuł: album przed singlem, potem popularniejsze wydanie
  if (!prev || (type === 'album' && prev.type === 'single') || (type === prev.type && c.fans > prev.fans)) out.set(key, c);
}

const list = [...out.values()]
  .sort((a, b) => b.fans - a.fans || a.cover - b.cover)
  .map(({ fans, ...c }) => c); // eslint-disable-line no-unused-vars
writeFileSync(
  new URL('../data/covers.json', import.meta.url),
  JSON.stringify({ _info: 'Generowane przez scripts/build-covers.mjs. Kolejność = popularność.', covers: list }, null, 1) + '\n',
);
console.log(`Zapisano ${list.length} okładek.`);
