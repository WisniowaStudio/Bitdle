// Buduje data/tracks.json z Deezera: cała dyskografia wykonawców (albumy, EP-ki, single)
// plus ich topka (tam są featy u innych). Trudność = popularność na Deezerze,
// liczona wspólnie dla wszystkich: kto jest bardziej znany, ma więcej łatwych utworów.
// Uruchamiane w GitHub Actions (workflow „Baza utworów”) albo lokalnie: node scripts/build-db.mjs
// Zapisujemy tylko dane o utworach. Okładek i podglądów nie przechowujemy – gra pobiera je
// z Deezera w przeglądarce, bo linki do podglądów wygasają.
import { writeFileSync } from 'node:fs';
import { albumTitle, all, banned, baseArtists, cleanTitle, credits, get, has, norm, ours, stats, titleKey, yearOf } from './deezer.mjs';

/** Jaka część wspólnego rankingu to poziom łatwy, a jaka średni. Reszta jest trudna. */
const SHARE = { easy: 0.12, mid: 0.28 };

/** Wersje, których nie chcemy w grze. */
const SKIP = /\b(instrumentals?|instrumentalna|acapella|a cappella|sped up|slowed|speed up|karaoke)\b|skit|[([]live\b/i;

const tracks = new Map(); // klucz: główny wykonawca|tytuł
const artists = [];
const artistIds = {};
const albumIds = {};
const albumOwners = {};

async function addTrack(t, ctx, base, fromTop = false) {
  if (t.readable === false || !t.preview) return;
  if (t.duration && t.duration < 45) return; // skity, wstawki
  const title = cleanTitle(t.title_short || t.title);
  if (SKIP.test(t.title) || SKIP.test(t.title_version || '')) return;
  const full = await get(`/track/${t.id}`); // contributors są tylko w pełnym utworze
  if (!full) return;
  const { mains, feat } = credits(full);
  const main = mains[0];
  if (!main || banned.has(norm(main))) return; // lista banned: główny wykonawca wykluczony, featy zostają
  // na cudzym albumie bierzemy tylko utwory, w których wykonawca naprawdę jest
  const there = has(mains, base) || has(feat, base);
  if (!fromTop && !there) return;
  if (!there) feat.push(base);
  const key = norm(main) + '|' + titleKey(title);
  const rank = full.rank || t.rank || 0;
  const prev = tracks.get(key);
  if (prev) {
    prev.rank = Math.max(prev.rank, rank);
    // ten sam utwór wydany wcześniej jako singiel, a potem na albumie → liczy się album
    if (!prev.album && ctx.album) Object.assign(prev, { album: ctx.album, albumYear: ctx.year });
    prev.sources.add(base);
    return;
  }
  // feat z cudzego albumu: tytuł wydania inny niż utworu
  const rel = fromTop && !ctx.album ? cleanTitle(full.album?.title || '') : '';
  const from = rel && titleKey(rel) !== titleKey(title) ? rel : '';
  tracks.set(key, {
    id: 'dz-' + t.id,
    title,
    artist: main,
    ...(mains.length > 1 ? { mains } : {}),
    ...(ctx.album ? { album: ctx.album, albumYear: ctx.year } : {}),
    ...(from ? { from } : {}),
    ...(feat.length ? { feat } : {}),
    deezerId: t.id,
    link: full.link || t.link,
    rank,
    sources: new Set([base]),
  });
}

const base = await baseArtists();

// Czyj jest album: jego głównego wykonawcy i tych z bazy, którzy są co najmniej w połowie utworów
// (jak OIO). Kto wpadł na jeden numer, ma go w „Feat”, a nie cały album. Liczymy z pełnej listy utworów.
async function owners(al) {
  const songs = [];
  for (const t of await all(`/album/${al.id}/tracks`)) {
    const full = await get(`/track/${t.id}`);
    if (full) songs.push(credits(full));
  }
  return base.map((b) => b.name).filter((n) => songs.filter((x) => has(x.mains, n) || has(x.feat, n)).length * 2 >= Math.max(1, songs.length));
}

for (const a of base) {
  artists.push(a.name);
  artistIds[a.name] = a.ids[0];
  // albumy od najstarszych, żeby utwór przypisać do oryginalnego wydania, a nie do deluxe
  const albums = (await Promise.all(a.ids.map((id) => all(`/artist/${id}/albums`))))
    .flat()
    .filter((al) => al.record_type !== 'compile' && ours(a, al.id))
    .sort((x, y) => (yearOf(x) || 9999) - (yearOf(y) || 9999) || (x.release_date || '').localeCompare(y.release_date || ''));
  for (const al of albums) {
    const year = yearOf(al);
    const title = albumTitle(al.title);
    const ctx = al.record_type === 'single' ? {} : { album: title, year };
    for (const t of await all(`/album/${al.id}/tracks`)) await addTrack(t, ctx, a.name);
    if (ctx.album && !albumIds[title]) {
      albumIds[title] = al.id;
      albumOwners[title] = await owners(al);
    }
  }
  // topka: tu są featy u innych wykonawców (bez albumu – trafiają do „Featy”)
  for (const id of a.ids)
    for (const t of await all(`/artist/${id}/top`)) if (ours(a, t.album?.id)) await addTrack(t, {}, a.name, true);
  console.log(`${a.name}: ${albums.length} wydań, razem ${tracks.size} utworów`);
}

// pos = miejsce we wspólnym rankingu popularności wszystkich utworów (0 = najpopularniejszy)
const ranked = [...tracks.values()].sort((x, y) => y.rank - x.rank || x.title.localeCompare(y.title, 'pl'));
const TOP = { easy: Math.round(ranked.length * SHARE.easy), mid: Math.round(ranked.length * (SHARE.easy + SHARE.mid)) };
const list = ranked.map((t, pos) => {
  const { rank, sources, ...rest } = t; // eslint-disable-line no-unused-vars
  return { ...rest, pos };
});
console.log(`Popularność na granicach: łatwy do ${ranked[TOP.easy - 1].rank}, średni do ${ranked[TOP.mid - 1].rank}, najwyższa ${ranked[0].rank}`);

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
  albumOwners,
  tracks: list,
};
writeFileSync(new URL('../data/tracks.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`Zapisano ${list.length} utworów (zapytań: ${stats.calls}).`);
