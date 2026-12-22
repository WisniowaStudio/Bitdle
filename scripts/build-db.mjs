// Buduje data/tracks.json z Deezera: cała dyskografia wykonawców (albumy, EP-ki, single)
// plus ich topka (tam są featy u innych). Trudność = miejsce w rankingu popularności Deezera.
// Uruchamiane w GitHub Actions (workflow „Baza utworów”) albo lokalnie: node scripts/build-db.mjs
// Zapisujemy tylko dane o utworach. Okładek i podglądów nie przechowujemy – gra pobiera je
// z Deezera w przeglądarce, bo linki do podglądów wygasają.
import { readFileSync, writeFileSync } from 'node:fs';

const API = 'https://api.deezer.com';
const cfg = JSON.parse(readFileSync(new URL('../config/artists.json', import.meta.url), 'utf8'));
/** pos < easy → łatwy, pos < mid → średni, reszta → trudny (pos liczony osobno dla każdego wykonawcy). */
const TOP = { easy: 15, mid: 40 };

const norm = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/\b(feat|ft)\b.*$/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const banned = new Set(cfg.banned.map(norm));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let calls = 0;
async function get(path) {
  for (let i = 0; i < 5; i++) {
    if (++calls % 8 === 0) await sleep(1000); // limit Deezera: 50 zapytań / 5 s
    const res = await fetch(API + path).catch(() => null);
    const j = res ? await res.json().catch(() => null) : null;
    if (j && !j.error) return j;
    await sleep(2000 * (i + 1));
  }
  throw new Error('Deezer nie odpowiada: ' + path);
}

async function all(path) {
  const out = [];
  let next = path + (path.includes('?') ? '&' : '?') + 'limit=100';
  while (next) {
    const j = await get(next.replace(API, ''));
    out.push(...(j.data || []));
    next = j.next || null;
  }
  return out;
}

/** „Tytuł (feat. X)” → „Tytuł”. */
const cleanTitle = (t) => t.replace(/\s*[([](feat|ft)\.?\s[^)\]]*[)\]]/gi, '').replace(/\s+/g, ' ').trim();
/** Wersje, których nie chcemy w grze. */
const SKIP = /\b(instrumental|instrumentalna|acapella|a cappella|sped up|slowed|speed up|karaoke)\b|skit/i;

async function findArtist(name) {
  const r = await get(`/search/artist?q=${encodeURIComponent(name)}&limit=10`);
  const hit = r.data.find((a) => norm(a.name) === norm(name));
  if (!hit) throw new Error('Nie znaleziono wykonawcy: ' + name);
  return hit;
}

const tracks = new Map(); // klucz: główny wykonawca|tytuł
const artists = [];
const artistIds = {};
const albumIds = {};

async function addTrack(t, ctx, base) {
  if (t.readable === false || !t.preview) return;
  if (t.duration && t.duration < 45) return; // skity, wstawki
  const title = cleanTitle(t.title_short || t.title);
  if (SKIP.test(t.title) || SKIP.test(t.title_version || '')) return;
  const full = await get(`/track/${t.id}`); // contributors są tylko w pełnym utworze
  const main = full.artist?.name || t.artist?.name || '';
  if (banned.has(norm(main))) return; // zasada Taco: główny wykonawca wykluczony, featy zostają
  const key = norm(main) + '|' + norm(title);
  const feat = [...new Set((full.contributors || []).map((c) => c.name))].filter(
    (n) => norm(n) !== norm(main) && !banned.has(norm(n)),
  );
  if (norm(main) !== norm(base) && !feat.some((f) => norm(f) === norm(base))) feat.push(base);
  const rank = full.rank || t.rank || 0;
  const prev = tracks.get(key);
  if (prev) {
    prev.rank = Math.max(prev.rank, rank);
    // ten sam utwór wydany wcześniej jako singiel, a potem na albumie → liczy się album
    if (!prev.album && ctx.album) Object.assign(prev, { album: ctx.album, albumYear: ctx.year });
    prev.sources.add(base);
    return;
  }
  tracks.set(key, {
    id: 'dz-' + t.id,
    title,
    artist: main,
    ...(ctx.album ? { album: ctx.album, albumYear: ctx.year } : {}),
    ...(feat.length ? { feat } : {}),
    deezerId: t.id,
    link: full.link || t.link,
    rank,
    sources: new Set([base]),
  });
}

for (const name of cfg.artists) {
  const a = await findArtist(name);
  artists.push(a.name);
  artistIds[a.name] = a.id;
  // albumy od najstarszych, żeby utwór przypisać do oryginalnego wydania, a nie do deluxe
  const albums = (await all(`/artist/${a.id}/albums`))
    .filter((al) => al.record_type !== 'compile')
    .sort((x, y) => (x.release_date || '').localeCompare(y.release_date || ''));
  for (const al of albums) {
    const year = Number((al.release_date || '').slice(0, 4)) || undefined;
    const title = al.title
      .replace(/\s*[([](deluxe|bonus)[^)\]]*[)\]]/i, '')
      .replace(/\s*:\s*CD\s*\d+$/i, '')
      .trim();
    const ctx = al.record_type === 'single' ? {} : { album: title, year };
    if (ctx.album && !albumIds[title]) albumIds[title] = al.id;
    for (const t of await all(`/album/${al.id}/tracks`)) await addTrack(t, ctx, a.name);
  }
  // topka: tu są featy u innych wykonawców (bez albumu – trafiają do „Featy”)
  for (const t of await all(`/artist/${a.id}/top`)) await addTrack(t, {}, a.name);
  console.log(`${a.name}: ${albums.length} wydań, razem ${tracks.size} utworów`);
}

// pos = miejsce w rankingu popularności u danego wykonawcy (najlepsze z jego list)
const pos = new Map();
for (const name of artists) {
  const mine = [...tracks.values()].filter((t) => t.sources.has(name)).sort((x, y) => y.rank - x.rank);
  mine.forEach((t, i) => pos.set(t, Math.min(pos.get(t) ?? Infinity, i)));
}

const list = [...tracks.values()]
  .map((t) => {
    const { rank, sources, ...rest } = t; // eslint-disable-line no-unused-vars
    return { ...rest, pos: pos.get(t) ?? 999 };
  })
  .sort((x, y) => x.pos - y.pos || x.title.localeCompare(y.title, 'pl'));

const albumYears = {};
for (const t of list) if (t.album && t.albumYear) albumYears[t.album] = t.albumYear;

const out = {
  _info: 'Generowane przez scripts/build-db.mjs z Deezera. Nie edytuj ręcznie – uruchom workflow „Baza utworów”.',
  updated: new Date().toISOString().slice(0, 10),
  artists,
  top: TOP,
  albumYears,
  artistIds,
  albumIds,
  tracks: list,
};
writeFileSync(new URL('../data/tracks.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`Zapisano ${list.length} utworów (zapytań: ${calls}).`);
