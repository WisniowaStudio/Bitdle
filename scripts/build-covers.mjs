// Buduje data/covers.json: albumy, EP-ki i single do trybu Okładka.
// Zapisujemy tylko id i dane wydań. Same okładki gra ładuje z Deezera w przeglądarce.
// Trudność = liczba fanów wydania na Deezerze (od najpopularniejszych).
import { writeFileSync } from 'node:fs';
import { albumTitle, all, banned, baseArtists, cleanTitle, credits, get, has, norm, ours, titleKey, yearOf } from './deezer.mjs';

const clean = (t) => cleanTitle(albumTitle(t));
const SKIP = /instrumental|acapella|sped up|slowed|karaoke|skit|[([]live\b/i;

const base = await baseArtists();
const ids = new Set();
for (const a of base)
  for (const id of a.ids)
    for (const al of await all(`/artist/${id}/albums`)) if (al.record_type !== 'compile' && ours(a, al.id)) ids.add(al.id);

const out = new Map();
for (const id of ids) {
  const al = await get(`/album/${id}`);
  if (!al) continue;
  const { mains, feat } = credits(al);
  const main = mains[0];
  if (!main || banned.has(norm(main)) || SKIP.test(al.title)) continue; // lista banned
  // Czyje to wydanie: własne wykonawcy, a wspólne albo cudze tylko wtedy, gdy jest co najmniej w połowie utworów.
  // Rola „Main” na Deezerze nie wystarcza, bo dostają ją też goście.
  const people = [...mains, ...feat];
  const artists = [];
  let songs = null;
  for (const { name } of base) {
    if (norm(name) === norm(main)) artists.push(name);
    else if (has(people, name) || !base.some((b) => norm(b.name) === norm(main))) {
      if (!songs) {
        songs = [];
        for (const t of al.tracks?.data || []) {
          const full = await get(`/track/${t.id}`);
          if (full) songs.push(credits(full));
        }
      }
      const n = songs.filter((x) => has(x.mains, name) || has(x.feat, name)).length;
      if (n && n * 2 >= songs.length) artists.push(name);
      else if (n) console.log(`Tylko ${n}/${songs.length}: ${name} na „${al.title}” (${main})`);
    }
  }
  if (!artists.length) continue;
  const title = clean(al.title);
  const key = norm(main) + '|' + titleKey(title);
  const type = al.record_type === 'single' ? 'single' : 'album';
  const c = { cover: al.id, title, artist: main, ...(mains.length > 1 ? { mains } : {}), ...(al.record_type === 'single' && feat.length ? { feat } : {}), artists, type, year: yearOf(al), fans: al.fans || 0, imgs: [al.md5_image].filter(Boolean) };
  // wspólny album wydany osobno na profilu każdego z autorów (amfisbena) to jedna okładka
  const twin = [...out].find(([k, o]) => k !== key && titleKey(o.title) === titleKey(title) && o.type === type && mains.length > 1 && o.mains && has(o.mains, main) && has(mains, o.artist));
  if (twin) {
    if (twin[1].fans >= c.fans) continue;
    out.delete(twin[0]);
  }
  const prev = out.get(key);
  // ten sam tytuł: album przed singlem, potem popularniejsze wydanie
  const win = !prev || (type === 'album' && prev.type === 'single') || (type === prev.type && c.fans > prev.fans) ? c : prev;
  if (prev) win.imgs = [...new Set([...win.imgs, ...(win === c ? prev : c).imgs])]; // wersje tej samej płyty mają różne okładki
  out.set(key, win);
}

// Ten sam obrazek na albumie i na singlu z niego: zostaje jedno wydanie (album, potem popularniejsze),
// bo inaczej dobra odpowiedź byłaby uznana za złą.
const seen = new Map();
const uniq = [...out.values()]
  .sort((a, b) => (a.type === 'single') - (b.type === 'single') || b.fans - a.fans)
  .filter((c) => {
    const o = seen.get(c.imgs[0]);
    if (o) console.log(`Ta sama okładka: „${c.title}” → „${o.title}” (${o.artist})`);
    else for (const m of c.imgs) seen.set(m, c);
    return !o;
  });

const list = uniq
  .sort((a, b) => b.fans - a.fans || a.cover - b.cover)
  .map(({ fans, imgs, ...c }) => c); // eslint-disable-line no-unused-vars
writeFileSync(
  new URL('../data/covers.json', import.meta.url),
  JSON.stringify({ _info: 'Generowane przez scripts/build-covers.mjs. Kolejność = popularność.', covers: list }, null, 1) + '\n',
);
console.log(`Zapisano ${list.length} okładek.`);
