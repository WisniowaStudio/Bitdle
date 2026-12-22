// Buduje data/covers.json: albumy, EP-ki i single do trybu Okładka.
// Zapisujemy tylko id i dane wydań. Same okładki gra ładuje z Deezera w przeglądarce.
// Trudność = liczba fanów wydania na Deezerze (od najpopularniejszych).
import { writeFileSync } from 'node:fs';
import { all, banned, baseArtists, canon, cleanTitle, get, norm, skipAlbums, titleKey } from './deezer.mjs';

const clean = (t) => cleanTitle(t.replace(/\s*[([](deluxe|bonus)[^)\]]*[)\]]/gi, '').replace(/\s*:\s*CD\s*\d+$/i, ''));
const SKIP = /instrumental|acapella|sped up|slowed|karaoke|skit|[([]live\b/i;

const base = await baseArtists();
const ids = new Set();
for (const a of base)
  for (const id of a.ids)
    for (const al of await all(`/artist/${id}/albums`)) if (al.record_type !== 'compile' && !skipAlbums.has(al.id)) ids.add(al.id);

const out = new Map();
for (const id of ids) {
  const al = await get(`/album/${id}`);
  if (!al) continue;
  const main = canon(al.artist?.name || '');
  if (banned.has(norm(main)) || SKIP.test(al.title)) continue; // zasada Taco
  const people = new Set([norm(main), ...(al.contributors || []).map((c) => norm(canon(c.name)))]);
  const artists = base.filter((b) => people.has(norm(b.name))).map((b) => b.name);
  if (!artists.length) continue;
  const title = clean(al.title);
  const key = norm(main) + '|' + titleKey(title);
  const type = al.record_type === 'single' ? 'single' : 'album';
  const year = Number((al.release_date || '').slice(0, 4));
  const c = { cover: al.id, title, artist: main, artists, type, year: year > 1900 ? year : undefined, fans: al.fans || 0 };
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
