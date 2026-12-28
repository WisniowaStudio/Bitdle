// Wspólne dla build-db.mjs i build-covers.mjs: konfiguracja wykonawców i zapytania do Deezera.
import { readFileSync } from 'node:fs';

const API = 'https://api.deezer.com';
export const cfg = JSON.parse(readFileSync(new URL('../config/artists.json', import.meta.url), 'utf8'));

export const norm = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/\b(feat|ft)\b.*$/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Klucz tytułu; tytuły z samych znaków („:(”) zostają, jak są. */
export const titleKey = (t) => norm(t) || t.toLowerCase().trim();

/** Bez dopisków „(feat. X)”, „(prod. X)” i zbędnego „/” na końcu. */
export const cleanTitle = (t) =>
  t
    .replace(/\s*[([](feat|ft|prod|co-prod)\b\.?[^)\]]*[)\]]/gi, '')
    .replace(/\s*\/\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();

export const banned = new Set(cfg.banned.map(norm));
export const skipAlbums = new Set(cfg.skipAlbums || []);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cache = new Map();
export const stats = { calls: 0 };

export async function get(path) {
  if (cache.has(path)) return cache.get(path);
  for (let i = 0; i < 6; i++) {
    stats.calls++;
    await sleep(115); // limit Deezera: 50 zapytań / 5 s
    const res = await fetch(API + path).catch(() => null);
    const j = res ? await res.json().catch(() => null) : null;
    if (j && !j.error) {
      cache.set(path, j);
      return j;
    }
    if (j?.error?.code === 800) return null; // nie ma takiego utworu
    await sleep(2000 * (i + 1));
  }
  throw new Error('Deezer nie odpowiada: ' + path);
}

export async function all(path) {
  const out = [];
  let next = path + (path.includes('?') ? '&' : '?') + 'limit=100';
  while (next) {
    const j = await get(next.replace(API, ''));
    out.push(...(j?.data || []));
    next = j?.next || null;
  }
  return out;
}

/** Wykonawcy z konfiguracji z id profili. */
export async function baseArtists() {
  const out = [];
  for (const a of cfg.artists) {
    const c = typeof a === 'string' ? { name: a } : a;
    let ids = c.ids;
    if (!ids) {
      const r = await get(`/search/artist?q=${encodeURIComponent(c.name)}&limit=10`);
      const hit = r.data.find((x) => norm(x.name) === norm(c.name));
      if (!hit) throw new Error('Nie znaleziono wykonawcy: ' + c.name);
      ids = [hit.id];
    }
    out.push({ name: c.name, ids, only: c.albums ? new Set(c.albums) : null });
  }
  return out;
}

const names = new Map();
for (const a of cfg.artists) {
  const c = typeof a === 'string' ? { name: a } : a;
  for (const n of [c.name, ...(c.aliases || [])]) names.set(norm(n), c.name);
}
/** „Bedoes” → „Bedoes 2115” itd.; pozostali bez zmian. */
export const canon = (name) => names.get(norm(name)) || name;

const hide = new Set((cfg.hide || []).map(norm));

/** Wszyscy z utworu albo wydania: główni (pierwszy = ten, pod którym jest na Deezerze) i goście. */
export function credits(x) {
  // „Pezet, Flirtini” to na Deezerze osobny profil duetu: rozbijamy go na osoby
  const people = (n) => (n.includes(', ') && n.split(', ').some((p) => names.has(norm(p))) ? n.split(', ') : [n]).map(canon);
  const first = people(x.artist?.name || '');
  const uniq = (l) => l.filter((n, i) => !hide.has(norm(n)) && l.findIndex((m) => norm(m) === norm(n)) === i);
  const list = x.contributors || [];
  const mains = uniq([...first, ...list.filter((c) => c.role === 'Main').flatMap((c) => people(c.name))]);
  const feat = uniq(list.flatMap((c) => people(c.name))).filter((n) => !mains.some((m) => norm(m) === norm(n)));
  return { mains, feat };
}
/** Rok wydania: z configu, gdy na Deezerze jest data wznowienia. */
const years = new Map(Object.entries(cfg.years || {}).map(([t, y]) => [norm(t), y]));
const noYear = new Set(cfg.noYear || []);
export function yearOf(al) {
  if (noYear.has(al.id)) return undefined;
  const y = years.get(norm(al.title)) || Number((al.release_date || '').slice(0, 4));
  return y > 1900 ? y : undefined;
}
export const has = (list, name) => list.some((n) => norm(n) === norm(name));

/** Czy wydanie z profilu naprawdę należy do tego wykonawcy. */
export const ours = (a, id) => !skipAlbums.has(id) && (!a.only || a.only.has(id));

/** Tytuł albumu bez dopisków: deluxe, edycja rozszerzona i reedycja to ten sam album. */
export const albumTitle = (t) =>
  t
    .replace(/\s*[([][^)\]]*(deluxe|bonus|extended|expanded|reedycja|remaster)[^)\]]*[)\]]/gi, '')
    .replace(/\s*:\s*CD\s*\d+$/i, '')
    .replace(/\s+(deluxe|ltd)$/i, '')
    .trim();
