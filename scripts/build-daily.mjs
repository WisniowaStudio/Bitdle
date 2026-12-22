// Kalendarz zagadek dnia: data/dni-audio.json i data/dni-okladka.json.
// Dni do dziś włącznie zostają nietknięte, od jutra układamy je od nowa z aktualnej bazy.
// Dzięki temu nowi wykonawcy ani zmiany popularności nie podmieniają zagadki w trakcie dnia.
// Użycie: node scripts/build-daily.mjs [audio|okladka]   (bez argumentu: oba)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { hash } from '../lib/text.ts';

const DAYS = 120; // na ile dni do przodu
const PAST = 14; // ile minionych dni trzymamy
const NO_REPEAT = 60; // przez tyle dni nic się nie powtarza
const LEVELS = ['easy', 'mid', 'hard'];
const read = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));

const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
const shift = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

const sources = {
  audio: () => {
    const { tracks, top } = read('data/tracks.json');
    const lvl = (t) => (t.pos < top.easy ? 'easy' : t.pos < top.mid ? 'mid' : 'hard');
    return tracks.map((t) => ({ id: t.id, artist: t.artist, title: t.title, lvl: lvl(t) }));
  },
  okladka: () => {
    const { covers } = read('data/covers.json');
    return covers.map((c, i) => ({ id: c.cover, artist: c.artist, title: c.title, lvl: LEVELS[Math.min(2, Math.floor((i * 3) / covers.length))] }));
  },
};

for (const kind of process.argv[2] ? [process.argv[2]] : Object.keys(sources)) {
  const file = `data/dni-${kind}.json`;
  const old = existsSync(new URL('../' + file, import.meta.url)) ? read(file).dni : {};
  const items = sources[kind]();
  const days = {};
  for (const d of Object.keys(old).sort()) if (d <= today && d >= shift(today, -PAST)) days[d] = old[d];
  for (let i = 0; i < DAYS; i++) {
    const d = shift(today, i);
    if (days[d]) continue;
    const used = new Set();
    for (let k = 1; k <= NO_REPEAT; k++) for (const x of Object.values(days[shift(d, -k)] || {})) used.add(x.title.toLowerCase());
    days[d] = {};
    for (const l of LEVELS) {
      const all = items.filter((x) => x.lvl === l);
      // dziś bez wpisu = pierwszy raz: ten sam wzór co na stronie, żeby zagadka się nie zmieniła
      const free = d === today ? all : all.filter((x) => !used.has(x.title.toLowerCase()));
      const pool = free.length ? free : all;
      const { id, artist, title } = pool[hash(d + kind + l) % pool.length];
      days[d][l] = { id, artist, title };
      used.add(title.toLowerCase());
    }
  }
  writeFileSync(
    new URL('../' + file, import.meta.url),
    `{\n "_info": "Generowane przez scripts/build-daily.mjs. Zagadki na kolejne dni.",\n "dni": {\n${Object.entries(days)
      .map(([d, v]) => `  "${d}": ${JSON.stringify(v)}`)
      .join(',\n')}\n }\n}\n`,
  );
  console.log(`${kind}: ${Object.keys(days).length} dni, dziś (${today}): ${LEVELS.map((l) => days[today][l].artist + ' – ' + days[today][l].title).join(' | ')}`);
}
