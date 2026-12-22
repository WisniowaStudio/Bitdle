// Buduje data/tracks.json z prawdziwych topek wykonawców na Deezerze.
// Uruchamiane w GitHub Actions (workflow „Baza utworów”) albo lokalnie: node scripts/build-db.mjs
// Zapisujemy tylko dane o utworach (tytuł, wykonawca, album, id Deezera). Okładek i podglądów
// nie przechowujemy – gra pobiera je z Deezera w przeglądarce, bo linki do podglądów wygasają.
import { readFileSync, writeFileSync } from 'node:fs';

const API = 'https://api.deezer.com';
const cfg = JSON.parse(readFileSync(new URL('../config/artists.json', import.meta.url), 'utf8'));
const TOP = { easy: 10, mid: 25 };
const LIMIT = 50;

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

async function get(path) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(API + path);
    const j = await res.json().catch(() => null);
    if (j && !j.error) return j;
    await sleep(1500 * (i + 1));
  }
  throw new Error('Deezer nie odpowiada: ' + path);
}

/** „Tytuł (feat. X)” → „Tytuł”. Inne dopiski (np. remix) zostają. */
const cleanTitle = (t) => t.replace(/\s*[([](feat|ft)\.?\s[^)\]]*[)\]]/gi, '').trim();

async function findArtist(name) {
  const r = await get(`/search/artist?q=${encodeURIComponent(name)}&limit=10`);
  const hit = r.data.find((a) => norm(a.name) === norm(name)) || r.data[0];
  if (!hit) throw new Error('Nie znaleziono wykonawcy: ' + name);
  return hit;
}

const albums = new Map();
async function albumInfo(id) {
  if (!albums.has(id)) {
    await sleep(120);
    const a = await get(`/album/${id}`);
    albums.set(id, { type: a.record_type, year: Number((a.release_date || '').slice(0, 4)) || undefined, title: a.title });
  }
  return albums.get(id);
}

const tracks = new Map();
const artists = [];

for (const name of cfg.artists) {
  const a = await findArtist(name);
  artists.push(a.name);
  const top = await get(`/artist/${a.id}/top?limit=${LIMIT}`);
  let pos = 0;
  const seen = new Set();
  for (const t of top.data) {
    const main = t.artist?.name || '';
    if (banned.has(norm(main))) continue; // zasada Taco: główny wykonawca wykluczony
    const title = cleanTitle(t.title_short || t.title);
    const key = norm(main) + '|' + norm(title);
    if (seen.has(key)) continue; // wersje explicit / clean tego samego utworu
    seen.add(key);

    const feat = (t.contributors || [])
      .map((c) => c.name)
      .filter((n) => norm(n) !== norm(main) && !banned.has(norm(n)));
    // utwór z topki wykonawcy, w którym nie jest głównym – zawsze liczy się jako jego feat
    if (norm(main) !== norm(a.name) && !feat.some((f) => norm(f) === norm(a.name))) feat.push(a.name);

    const al = t.album?.id ? await albumInfo(t.album.id) : null;
    const isAlbum = al && al.type !== 'single';
    const prev = tracks.get(key);
    if (prev) {
      prev.pos = Math.min(prev.pos, pos);
    } else {
      tracks.set(key, {
        id: 'dz-' + t.id,
        title,
        artist: main,
        ...(isAlbum ? { album: al.title, albumYear: al.year } : {}),
        ...(feat.length ? { feat: [...new Set(feat)] } : {}),
        pos,
        deezerId: t.id,
        link: t.link,
      });
    }
    pos++;
  }
  console.log(`${a.name}: ${pos} utworów`);
}

const list = [...tracks.values()].sort((x, y) => x.pos - y.pos || x.title.localeCompare(y.title, 'pl'));
const albumYears = {};
for (const t of list) if (t.album && t.albumYear) albumYears[t.album] = t.albumYear;

const out = {
  _info: 'Generowane przez scripts/build-db.mjs z topek Deezera. Nie edytuj ręcznie – uruchom workflow „Baza utworów”.',
  updated: new Date().toISOString().slice(0, 10),
  artists,
  top: TOP,
  albumYears,
  tracks: list,
};
writeFileSync(new URL('../data/tracks.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`Zapisano ${list.length} utworów.`);
