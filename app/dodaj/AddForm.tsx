'use client';

import { useEffect, useState } from 'react';
import tekstyJson from '@/data/teksty.json';
import { LEVEL_CAP, TEKST_LIMIT } from '@/lib/constants';
import { levelOf, LIB } from '@/lib/data';
import { store } from '@/lib/storage';
import { norm, plural } from '@/lib/text';
import type { TekstEntry, Track, WersEntry } from '@/lib/types';
import s from './AddForm.module.css';

interface Data {
  tekst: TekstEntry[];
  wersy: WersEntry[];
}
type Tab = 'tekst' | 'wersy';

const FILE = tekstyJson as unknown as Data & { _info: string };
const EDIT = 'https://github.com/WisniowaStudio/Bitdle/edit/main/data/teksty.json';
const split = (t: string) => t.trim().split(/\s+/).filter((w) => norm(w));
const bare = (w: string) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

/** Wpisy z pliku w repo + szkic z tej przeglądarki, bez powtórek. */
function merge(draft: Data): Data {
  const add = <T extends object>(a: T[], b: T[]) => [...a, ...b.filter((x) => !a.some((y) => same(x, y)))];
  return { tekst: add(FILE.tekst, draft.tekst || []), wersy: add(FILE.wersy, draft.wersy || []) };
}

/** Pomocnik do data/teksty.json. Nic nie wysyła: składa plik, który wkleja się na GitHubie. */
export default function AddForm() {
  const [data, setData] = useState<Data>({ tekst: FILE.tekst, wersy: FILE.wersy });
  const [tab, setTab] = useState<Tab>('tekst');
  const [q, setQ] = useState('');
  const [track, setTrack] = useState<Track | null>(null);
  const [text, setText] = useState('');
  const [gap, setGap] = useState(2);
  const [copied, setCopied] = useState('');

  useEffect(() => setData(merge(store.get<Data>('teksty-szkic', { tekst: [], wersy: [] }))), []);

  const save = (d: Data) => {
    setData(d);
    store.set('teksty-szkic', d);
    setCopied('');
  };

  const words = split(text);
  const n = words.length;
  const found = q && !track ? LIB.tracks.filter((t) => norm(t.artist + ' ' + t.title).includes(norm(q))).slice(0, 6) : [];

  let problem = '';
  let entry: TekstEntry | WersEntry | null = null;
  if (!track) problem = 'Wybierz utwór z listy.';
  else if (tab === 'tekst') {
    const t = words.slice(0, TEKST_LIMIT).join(' ');
    if (n < TEKST_LIMIT) problem = `Brakuje jeszcze ${TEKST_LIMIT - n} ${plural(TEKST_LIMIT - n, 'słowa', 'słów', 'słów')}.`;
    else if (` ${norm(t)} `.includes(` ${norm(track.title)} `)) problem = 'We fragmencie pada tytuł. Weź inny kawałek.';
    else entry = { title: track.title, artist: track.artist, text: t };
  } else if (n < gap + 2) problem = 'Wers jest za krótki na taką lukę.';
  else if (n > 20) problem = 'Za długi. Wpisz tylko jeden wers.';
  else
    entry = {
      title: track.title,
      artist: track.artist,
      line: words.slice(0, -gap).join(' '),
      answer: words.slice(-gap).map(bare).join(' '),
      next: '',
    };

  const add = () => {
    if (!entry) return;
    if (tab === 'tekst') save({ ...data, tekst: [...data.tekst, entry as TekstEntry] });
    else save({ ...data, wersy: [...data.wersy, entry as WersEntry] });
    setText('');
    setTrack(null);
    setQ('');
  };

  const list = data[tab];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify({ _info: FILE._info, tekst: data.tekst, wersy: data.wersy }, null, 1) + '\n');
      setCopied('Skopiowane. Teraz otwórz plik na GitHubie.');
    } catch {
      setCopied('Nie udało się skopiować.');
    }
  };

  return (
    <main className={s.wrap}>
      <h1>Dodaj teksty</h1>
      <p className={s.hint}>Szkic zapisuje się w tej przeglądarce. W grze pojawi się po wklejeniu pliku na GitHubie.</p>

      <div className={s.tabs}>
        {(['tekst', 'wersy'] as Tab[]).map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === 'tekst' ? 'Tekst' : 'Dokończ wers'} ({data[t].length})
          </button>
        ))}
      </div>

      <label htmlFor="utwor">Utwór</label>
      <input
        id="utwor"
        value={track ? `${track.artist} · ${track.title}` : q}
        placeholder="Wpisz tytuł albo wykonawcę"
        autoComplete="off"
        onChange={(e) => {
          setTrack(null);
          setQ(track ? '' : e.target.value);
        }}
      />
      {found.length > 0 && (
        <div className={s.found}>
          {found.map((t) => (
            <button key={t.id} type="button" onClick={() => setTrack(t)}>
              <span>
                {t.artist} · {t.title}
              </span>
              <small>{LEVEL_CAP[levelOf(t)]}</small>
            </button>
          ))}
        </div>
      )}

      <label htmlFor="fragment">{tab === 'tekst' ? 'Fragment, 15 słów' : 'Cały wers'}</label>
      <textarea id="fragment" rows={4} value={text} onChange={(e) => setText(e.target.value)} />

      {tab === 'wersy' && (
        <div className={s.gap}>
          <span>Ile ostatnich słów ukryć?</span>
          {[1, 2, 3, 4].map((x) => (
            <button key={x} type="button" aria-pressed={gap === x} onClick={() => setGap(x)}>
              {x}
            </button>
          ))}
        </div>
      )}

      <p className={s.status} role="status">
        {problem ||
          (tab === 'tekst'
            ? n > TEKST_LIMIT
              ? `Zapisze się pierwsze ${TEKST_LIMIT} słów.`
              : 'Gotowe, 15 słów.'
            : `Do zgadnięcia: „${(entry as WersEntry).answer}”`)}
      </p>
      <button type="button" className={s.main} disabled={!entry} onClick={add}>
        Dodaj
      </button>

      <h2>Dodane: {list.length}</h2>
      {list.length === 0 && <p className={s.hint}>Jeszcze nic. Na start wystarczy około 10.</p>}
      <ul className={s.list}>
        {list.map((x, i) => (
          <li key={i}>
            <div>
              <b>
                {x.artist} · {x.title}
              </b>
              <span>{'text' in x ? x.text : `${x.line} [${x.answer}]`}</span>
            </div>
            <button
              type="button"
              aria-label={`Usuń: ${x.title}`}
              onClick={() =>
                save(tab === 'tekst' ? { ...data, tekst: data.tekst.filter((_, j) => j !== i) } : { ...data, wersy: data.wersy.filter((_, j) => j !== i) })
              }
            >
              Usuń
            </button>
          </li>
        ))}
      </ul>

      <h2>Wrzuć do gry</h2>
      <ol className={s.steps}>
        <li>Skopiuj plik przyciskiem poniżej.</li>
        <li>Otwórz go na GitHubie, zaznacz całość (Ctrl+A) i wklej (Ctrl+V).</li>
        <li>Kliknij „Commit changes”. Strona przebuduje się w około minutę.</li>
      </ol>
      <div className={s.row}>
        <button type="button" className={s.main} onClick={copy} disabled={!data.tekst.length && !data.wersy.length}>
          Skopiuj plik
        </button>
        <a href={EDIT} target="_blank" rel="noopener noreferrer">
          Otwórz na GitHubie
        </a>
      </div>
      <p className={s.status} role="status">
        {copied}
      </p>
    </main>
  );
}
