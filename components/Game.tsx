'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { KIND_LABEL, LEVEL_COLOR, LEVEL_LOWER, LEVELS, MIN_POOL, STEPS, TEKST_LIMIT, WERS_TRIES } from '@/lib/constants';
import { albumOf, credit, featOf, LIB, mainsOf, sameSong, TEKST, trackFor, WERSY } from '@/lib/data';
import { deezerTrack, type DeezerTrack } from '@/lib/deezer';
import { albumImage, allowedBy, artistImage, filterSig, groups } from '@/lib/filter';
import { LYRICS_ON, lyricRound, seededOrder } from '@/lib/lyrics';
import { coverAllowed, coverPool, COVERS, coverUrl, dailyCover, GRIDS } from '@/lib/covers';
import { dailyOdd, ODD_LIMIT, randomOdd, type OddItem } from '@/lib/niepasuje';
import { poolFor, type DailyPicks } from '@/lib/pick';
import { getPassa, hitPassa, liveStreak, store, EMPTY_STATS, type DailyResult, type Stats, type WersDayRow } from '@/lib/storage';
import { closeEnough, hash, norm, num, plural, praise, praiseTime } from '@/lib/text';
import { busy } from '@/lib/update';
import type { CoverItem, DayInfo, EndlessLevel, Kind, Level, Mode, TekstEntry, Track, Try, WersEntry } from '@/lib/types';
import TopBar from './TopBar';
import { KindTabs, ModeSwitch } from './Tabs';
import Flame from './Flame';
import { DailyBar, EndlessBar, type LevelMark } from './Levels';
import PickButton from './PickButton';
import AudioClue from './game/AudioClue';
import CoverClue from './game/CoverClue';
import OddClue from './game/OddClue';
import TekstClue from './game/TekstClue';
import WersClue from './game/WersClue';
import GuessBar, { type Candidate } from './game/GuessBar';
import Finale, { type FinaleInfo } from './game/Finale';
import Hints from './game/Hints';
import History from './game/History';
import RevealCard, { type RevealInfo } from './game/RevealCard';
import { useClipPlayer } from './game/useClipPlayer';
import { ConfirmModal, RulesModal, StatsModal, type KindStats } from './modals/InfoModals';
import ResultModal, { type GridCell, type ResultView } from './modals/ResultModal';
import PickerModal from './modals/PickerModal';
import s from './Game.module.css';

type Item = (Track | CoverItem | OddItem | TekstEntry | WersEntry) & { title: string; artist: string; copyright?: string; pixel?: string };
type ModalName = null | 'rules' | 'stats' | 'confirm' | 'result' | 'pick';

interface Round {
  item: Item | null;
  tries: Try[];
  done: boolean;
  win: boolean;
  /** Nie pasuje: kiedy ruszył zegar. */
  t0?: number;
}

const EMPTY_ROUND: Round = { item: null, tries: [], done: false, win: false };
const EMO: Record<GridCell, string> = { ok: '🟩', wrong: '🟥', half: '🟨', skip: '⬛', '': '⬜' };

const loadFilter = (): Set<string> | null => {
  const f = store.get<string[] | null>('filter', null);
  return f && f.length ? new Set(f) : null;
};

export default function Game({ day, picks }: { day: DayInfo; picks: DailyPicks }) {
  const [mode, setMode] = useState<Mode>('daily');
  const [kind, setKind] = useState<Kind>('audio');
  const [dlvl, setDlvl] = useState<Level>('easy');
  const [lvl, setLvl] = useState<EndlessLevel>('easy');
  const [filter, setFilter] = useState<Set<string> | null>(null);
  const [modal, setModal] = useState<ModalName>(null);
  const [round, setRound] = useState<Round>(EMPTY_ROUND);
  const [res, setRes] = useState<WersDayRow[]>([]); // Dokończ wers: wyniki dnia
  const [streak, setStreak] = useState(0);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState('');
  const [flameFx, setFlameFx] = useState(0);
  const [finale, setFinale] = useState<FinaleInfo | null>(null);
  const [toast, setToast] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [dz, setDz] = useState<{ id: number; data: DeezerTrack | null; err?: boolean } | null>(null);
  const [load, setLoad] = useState<'' | 'loading' | 'error'>('');
  const loadId = useRef(0);
  const used = useRef(new Set<string>());
  const resultTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => setFilter(loadFilter()), []);

  const today = day.date;
  const filt = mode === 'endless' ? filter : null;
  const sig = filterSig(filt);
  const allowed = useMemo(() => allowedBy(filt), [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  const sourceFor = useCallback(
    (k: Kind): Item[] => k === 'okladka' ? COVERS.filter(coverAllowed(filt)) : ((k === 'audio' || k === 'niepasuje' || LYRICS_ON ? LIB.tracks : k === 'tekst' ? TEKST : WERSY) as Item[]).filter(allowed),
    [allowed], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const dkey = (k: Kind, l: Level) => `d:${today}:${k}:${l}`;
  const wkey = `d:${today}:wers`;
  const bestKey = `bestS:${kind}:${lvl}${sig ? ':' + hash(sig) : ''}`;

  const { tries, done, win } = round;
  const limit = ODD_LIMIT[mode === 'daily' ? dlvl : lvl];
  // tuż po zmianie zakładki w stanie jest jeszcze utwór z poprzedniej – nie rysujemy go w nowej
  const fits = round.item && (kind === 'okladka' ? 'cover' in round.item && 'artists' in round.item : kind === 'niepasuje' ? 'four' in round.item : kind === 'wers' ? 'answer' in round.item : kind === 'tekst' ? 'text' in round.item : 'id' in round.item);
  const item = fits ? round.item : null;
  const words = kind === 'tekst' && item && 'text' in item ? item.text.split(/\s+/) : [];
  const max = kind === 'wers' ? WERS_TRIES : kind === 'tekst' ? Math.min(words.length, TEKST_LIMIT) : kind === 'okladka' ? GRIDS.length : kind === 'niepasuje' ? 1 : STEPS.length;
  const step = done ? STEPS.length - 1 : Math.min(tries.length, STEPS.length - 1);
  const stage = Math.min(res.length, 2);
  const curLevel: EndlessLevel = mode === 'daily' ? (kind === 'wers' ? LEVELS[stage] : dlvl) : lvl;
  // Dokończ wers: po rundzie `res` już liczy następny poziom, a animacja ma mieć kolor zakończonego
  const finaleLevel: EndlessLevel = mode === 'daily' && kind === 'wers' && done ? LEVELS[Math.max(0, res.length - 1)] : curLevel;

  /* ---------- wybór utworu ---------- */
  const dailyItem = useCallback(
    (k: Kind, l: Level, wersIdx = 0): Item | null => {
      if (k === 'audio') return LIB.tracks.find((t) => t.id === picks.audio[l]) || null;
      if (k === 'okladka') return dailyCover(today, l);
      if (k === 'niepasuje') return dailyOdd(today, l);
      if (k === 'tekst') {
        const i = picks.tekst[l];
        return i === null ? null : TEKST[i] || null;
      }
      const i = picks.wers[wersIdx];
      return i === null || i === undefined ? null : WERSY[i] || null;
    },
    [picks, today],
  );

  /** Tekst i Dokończ wers z Musixmatch: runda pojawia się, gdy przyjdzie tekst. */
  const loadLyrics = useCallback((k: 'tekst' | 'wers', list: Track[], seed: string, base: Omit<Round, 'item'>) => {
    const id = ++loadId.current;
    setRound(EMPTY_ROUND);
    setLoad('loading');
    lyricRound(k, list, seed).then(
      (it) => {
        if (id !== loadId.current) return;
        setLoad('');
        if (it) used.current.add(it.title);
        setRound({ ...base, item: it as Item | null });
      },
      () => id === loadId.current && setLoad('error'),
    );
  }, []);

  const dailyLyrics = useCallback(
    (k: 'tekst' | 'wers', l: Level, base: Omit<Round, 'item'>) => {
      const seed = `${today}${k}${l}`;
      loadLyrics(k, seededOrder(poolFor(LIB.tracks, l), seed), seed, base);
    },
    [today, loadLyrics],
  );

  const randomItem = useCallback((): Item | null => {
    if (kind === 'niepasuje') return randomOdd(filt, lvl, used.current);
    const p: Item[] = kind === 'okladka' ? coverPool(sourceFor(kind) as CoverItem[], lvl) : poolFor(sourceFor(kind), lvl, MIN_POOL);
    if (!p.length) return null;
    let free = p.filter((x) => !used.current.has(x.title));
    if (!free.length) {
      p.forEach((x) => used.current.delete(x.title));
      free = p;
    }
    const it = free[Math.floor(Math.random() * free.length)];
    used.current.add(it.title);
    return it;
  }, [kind, lvl, sourceFor]);

  /** go = zegar w „Nie pasuje” rusza od razu (kolejna runda tej samej serii). */
  const newRound = useCallback((go = false) => {
    clearTimeout(resultTimer.current);
    setFinale(null);
    setModal(null);
    setMsg('');
    if (LYRICS_ON && (kind === 'tekst' || kind === 'wers')) {
      const p = poolFor(sourceFor(kind) as Track[], lvl, MIN_POOL);
      const free = p.filter((x) => !used.current.has(x.title));
      if (!free.length) p.forEach((x) => used.current.delete(x.title));
      const seed = String(Math.random());
      loadLyrics(kind, seededOrder(free.length ? free : p, seed), seed, EMPTY_ROUND);
      return;
    }
    setRound({ ...EMPTY_ROUND, item: randomItem(), t0: go ? Date.now() : undefined });
  }, [randomItem, kind, lvl, sourceFor, loadLyrics]);

  const start = useCallback(() => {
    clearTimeout(resultTimer.current);
    setFinale(null);
    setModal((m) => (m === 'result' || m === 'confirm' ? null : m));
    setMsg('');
    setStreak(0);
    setFlameFx(0);
    setOver(false);
    used.current.clear();
    loadId.current++;
    setLoad('');
    if (mode === 'endless') {
      setRes([]);
      newRound();
      return;
    }
    if (kind === 'wers') {
      const sv = store.get<{ res: WersDayRow[]; cur?: Try[] }>(wkey, { res: [] });
      const rows = sv.res || [];
      setRes(rows);
      if (rows.length >= 3) {
        const last = rows[rows.length - 1];
        const base = { tries: last.tr || [], done: true, win: !!last.pts };
        if (LYRICS_ON) return dailyLyrics('wers', 'hard', base);
        const today3 = dailyItem('wers', 'hard', 2);
        const it = today3?.title === last.t ? today3 : WERSY.find((w) => w.title === last.t) || today3;
        setRound({ item: it, tries: last.tr || [], done: true, win: !!last.pts });
      } else if (LYRICS_ON) {
        dailyLyrics('wers', LEVELS[rows.length], { tries: sv.cur || [], done: false, win: false });
      } else {
        setRound({ item: dailyItem('wers', LEVELS[rows.length], rows.length), tries: sv.cur || [], done: false, win: false });
      }
      return;
    }
    setRes([]);
    const sv = store.get<DailyResult | null>(dkey(kind, dlvl), null);
    if (LYRICS_ON && kind === 'tekst')
      return dailyLyrics('tekst', dlvl, { tries: sv?.tries || [], done: !!sv?.done, win: !!sv?.win });
    setRound({ item: dailyItem(kind, dlvl), tries: sv?.tries || [], done: !!sv?.done, win: !!sv?.win, t0: sv?.t0 });
  }, [mode, kind, dlvl, wkey, dailyItem, dailyLyrics, newRound]); // eslint-disable-line react-hooks/exhaustive-deps

  // nowa gra po zmianie trybu, rodzaju, poziomu albo wyboru wykonawców
  useEffect(() => {
    start();
  }, [mode, kind, dlvl, lvl, sig]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- Deezer: podgląd, okładka, link ---------- */
  const cov = kind === 'okladka' ? (item as CoverItem | null) : null;
  const dzId = item && !cov ? (('deezerId' in item && item.deezerId) || trackFor(item)?.deezerId) : undefined;
  useEffect(() => {
    if (!dzId) return setDz(null);
    let live = true;
    setDz({ id: dzId, data: null });
    deezerTrack(dzId).then(
      (data) => live && setDz({ id: dzId, data }),
      () => live && setDz({ id: dzId, data: null, err: true }),
    );
    return () => {
      live = false;
    };
  }, [dzId]);
  const dzData = dz && dz.id === dzId ? dz.data : null;
  const preview = kind === 'audio' ? dzData?.preview || null : null;
  const player = useClipPlayer(preview);

  // brak podglądu na Deezerze: w Bez końca losujemy inny utwór
  useEffect(() => {
    if (kind !== 'audio' || !dz || dz.id !== dzId || (!dz.err && (!dz.data || dz.data.preview))) return;
    if (mode === 'endless' && !done && !tries.length) newRound();
    else setMsg(dz.err ? 'Nie udało się połączyć z Deezerem. Sprawdź internet i odśwież stronę.' : 'Ten fragment jest teraz niedostępny na Deezerze.');
  }, [dz]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPlay = () => {
    if (!preview || !player.ready) {
      if (!msg) setMsg('Ładuję fragment…');
      return;
    }
    if (msg === 'Ładuję fragment…') setMsg('');
    player.play(STEPS[step]);
  };

  useEffect(() => {
    if (player.ready) setMsg((m) => (m === 'Ładuję fragment…' ? '' : m));
  }, [player.ready]);

  // w Bez końca seria i próby żyją tylko w pamięci: bez odświeżania strony w trakcie
  useEffect(() => {
    busy.now = (mode === 'endless' && !over && (streak > 0 || (tries.length > 0 && !done))) || (!!round.t0 && !done);
    return () => {
      busy.now = false;
    };
  }, [mode, over, streak, tries.length, done, round.t0]);

  // spacja = odtwórz (poza polem tekstowym)
  const playRef = useRef(onPlay);
  playRef.current = onPlay;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' || kind !== 'audio' || modal) return;
      const t = (e.target as HTMLElement).tagName;
      if (t === 'INPUT' || t === 'BUTTON' || t === 'TEXTAREA') return;
      e.preventDefault();
      playRef.current();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [kind, modal]);

  /* ---------- przebieg rundy ---------- */
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast((x) => (x === t ? '' : x)), 1800);
  };

  const gridOf = (t: Try[], n = max): GridCell[] => Array.from({ length: n }, (_, i) => t[i]?.r || '');

  /** Codzienna seria = dni z rzędu z co najmniej jednym trafieniem. Gaśnie, gdy cały dzień jest przegrany. */
  const updateStats = (k: Kind, won: boolean, firstOfDay: boolean, dayLost: boolean) => {
    const key = 'stats:' + k;
    const st = { ...store.get<Stats>(key, EMPTY_STATS) };
    if (firstOfDay) st.played++;
    if (won && st.last !== today) {
      st.wins++;
      st.streak = st.last === day.yesterday ? st.streak + 1 : 1;
      st.max = Math.max(st.max, st.streak);
      st.last = today;
    } else if (dayLost && st.last !== today) st.streak = 0;
    store.set(key, st);
  };

  /** Napisy do animacji końca rundy. */
  const finaleFor = (won: boolean, t: Try[], ns: number, record: boolean): FinaleInfo => {
    const endless = mode === 'endless';
    if (!won && !endless && kind === 'niepasuje' && t[0].r === 'skip') return { win: false, lines: ['Koniec', 'czasu'] };
    if (!won)
      return endless
        ? { win: false, lines: ['Koniec', 'serii'], sub: `seria ${ns}` }
        : { win: false, lines: ['Tym', 'razem', 'nie'] };
    const n = t.length;
    if (kind === 'niepasuje') {
      const sec = t[0].s ?? limit;
      return { win: true, lines: [praiseTime(sec, limit)], sub: `w ${num(sec)} s`, scraps: Math.round(38 - 24 * (sec / limit)) };
    }
    const lines = [praise(n, max)];
    return {
      win: true,
      lines,
      sub: `w ${n}. próbie${kind === 'audio' ? ` · ${num(STEPS[n - 1])} s` : ''}`,
      streak: endless ? ns : undefined,
      record,
      scraps: n === 1 ? 38 : Math.round(26 - 14 * ((n - 1) / Math.max(1, max - 1))),
    };
  };

  const end = (won: boolean, t: Try[]) => {
    const prevBest = mode === 'endless' ? store.get<number>(bestKey, 0) : 0;
    const nextStreak = won ? streak + 1 : streak;
    player.stop();
    setRound((r) => ({ ...r, tries: t, done: true, win: won }));
    if (won && hitPassa(today, day.yesterday)) setFlameFx((n) => n + 1);
    if (mode === 'endless') {
      const ns = nextStreak;
      setStreak(ns);
      if (!won) setOver(true);
      if (ns > store.get<number>(bestKey, 0)) store.set(bestKey, ns);
    } else if (kind === 'wers') {
      const row: WersDayRow = { pts: won ? 1 : 0, g: gridOf(t, WERS_TRIES), t: item!.title, tr: t };
      const rows = [...res, row];
      store.set(wkey, { res: rows });
      setRes(rows);
      const anyWin = rows.some((x) => x.pts > 0);
      updateStats('wers', anyWin, rows.length === 1, rows.length >= 3 && !anyWin);
    } else {
      store.set(dkey(kind, dlvl), { done: true, win: won, tries: t } satisfies DailyResult);
      const lost = LEVELS.every((l) => {
        const d = store.get<DailyResult | null>(dkey(kind, l), null);
        return d?.done && !d.win;
      });
      updateStats(kind, won, true, lost);
    }
    // Nie pasuje w serii: liczy się tempo, więc bez plakatu i okna, od razu można iść dalej
    if (kind === 'niepasuje' && mode === 'endless' && won) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      resultTimer.current = setTimeout(() => setModal('result'), 350);
      return;
    }
    // Okładka i Dokończ wers najpierw pokazują odpowiedź na miejscu, dopiero potem plakat
    const f = finaleFor(won, t, nextStreak, won && prevBest > 0 && nextStreak > prevBest);
    resultTimer.current = setTimeout(() => setFinale(f), kind === 'okladka' ? 850 : kind === 'niepasuje' ? 1000 : kind === 'wers' ? 650 : 120);
  };

  const add = (t: Try) => {
    player.stop();
    const next = [...tries, t];
    if (next.length >= max) return end(false, next);
    setRound((r) => ({ ...r, tries: next }));
    if (mode === 'daily') {
      if (kind === 'wers') store.set(wkey, { res, cur: next });
      else store.set(dkey(kind, dlvl), { done: false, win: false, tries: next } satisfies DailyResult);
    }
    if (t.r === 'wrong' || t.r === 'half') setShakeKey((k) => k + 1);
    if (t.r === 'half') flash(kind === 'okladka' ? 'Dobry wykonawca, inne wydanie' : 'Dobry wykonawca, inny utwór');
  };

  // podpowiedzi: przy wybranych wykonawcach tylko ich utwory i wydania
  const guessPool = useMemo<Candidate[]>(() => {
    if (kind === 'okladka')
      return COVERS.filter(coverAllowed(filt))
        .map((c) => ({ title: c.title, artist: c.artist, by: credit(c) }))
        .sort((a, b) => a.title.localeCompare(b.title, 'pl'));
    const seen = new Set<string>();
    return ([...LIB.tracks, ...TEKST] as Item[])
      .filter((t) => {
        const k = norm(t.artist) + '|' + (norm(t.title) || t.title);
        if (seen.has(k) || !allowed(t)) return false;
        seen.add(k);
        return true;
      })
      .map((t) => ({ title: t.title, artist: t.artist, by: credit(trackFor(t) || t) }));
  }, [kind, sig, allowed]); // eslint-disable-line react-hooks/exhaustive-deps

  const onGuess = (text: string, selected: Candidate | null): boolean => {
    if (done || !item) return false;
    if (kind === 'wers') {
      const answer = (item as WersEntry).answer;
      if (closeEnough(text, answer)) end(true, [...tries, { r: 'ok', label: text }]);
      else add({ r: 'wrong', label: text });
      return true;
    }
    let c = selected;
    if (!c) {
      const n = norm(text);
      const hits = n
        ? guessPool.filter((t) => norm(t.title) === n || t.by.split(/, | ft\. /).some((a) => norm(a + ' ' + t.title) === n || norm(t.title + ' ' + a) === n))
        : [];
      // sam tytuł, który ma kilku raperów: liczymy na korzyść gracza
      c = hits.find((t) => sameSong(t, item)) || hits[0] || null;
    }
    if (!c) {
      setMsg(kind === 'okladka' ? 'Wybierz wydanie z listy.' : 'Wybierz utwór z listy.');
      return false;
    }
    setMsg('');
    const full = (cov ? COVERS.find((o) => o.title === c.title && o.artist === c.artist) : trackFor(c)) || c;
    const label = `${c.title} · ${mainsOf(full).join(', ')}`;
    // „dobry wykonawca” także wtedy, gdy zgadza się jeden z kilku głównych
    const mine = new Set(mainsOf(cov || trackFor(item) || item).map(norm));
    const sameArtist = (o: Candidate) =>
      mainsOf((cov && COVERS.find((v) => v.title === o.title && v.artist === o.artist)) || (!cov && trackFor(o)) || o).some((n) => mine.has(norm(n)));
    if (sameSong(c, item)) end(true, [...tries, { r: 'ok', label }]);
    else add({ r: sameArtist(c) ? 'half' : 'wrong', label });
    return true;
  };

  const last = !done && tries.length === max - 1;
  const onSkip = () => {
    if (done || !item) return;
    if (last) setModal('confirm');
    else add({ r: 'skip' });
  };

  /* ---------- Nie pasuje ---------- */
  const odd = kind === 'niepasuje' ? (item as OddItem | null) : null;
  const took = tries[0]?.s;
  const startClock = () => {
    const t0 = Date.now();
    setRound((r) => ({ ...r, t0 }));
    if (mode === 'daily') store.set(dkey(kind, dlvl), { done: false, win: false, tries: [], t0 } satisfies DailyResult);
  };
  const pickOdd = (i: number, sec: number) => {
    if (done || !odd) return;
    end(i === odd.odd, [{ r: i === odd.odd ? 'ok' : 'wrong', label: odd.four[i].title, i, s: sec }]);
  };
  const oddText = !odd || !done ? '' : win ? `${praiseTime(took ?? limit, limit)} · ${num(took ?? limit)} s` : tries[0]?.r === 'skip' ? 'Koniec czasu' : 'Tym razem nie';

  /* ---------- wynik ---------- */
  const info: RevealInfo | null = cov
    ? {
        title: cov.title,
        artist: mainsOf(cov).join(', '),
        feat: cov.feat || [],
        album: `${cov.type === 'single' ? 'Singiel' : 'Album'}${cov.year ? ` ${cov.year}` : ''}`,
        cover: coverUrl(cov),
        link: `https://www.deezer.com/album/${cov.cover}`,
      }
    : item
    ? {
        title: item.title,
        artist: mainsOf(trackFor(item) || item).join(', '),
        feat: 'feat' in item && item.feat ? item.feat : featOf(item),
        album: kind === 'audio' ? (item as Track).album || (item as Track).from || 'Singiel' : albumOf(item),
        // utwór z albumu ma okładkę albumu, nawet jeśli wcześniej wyszedł jako singiel
        cover: albumImage(trackFor(item)?.album || '') || dzData?.cover,
        link: dzData?.link || ('link' in item ? item.link : undefined) || trackFor(item)?.link,
        note: odd ? `Pozostałe trzy: ${odd.main}` : undefined,
      }
    : null;

  const passa = getPassa(today, day.yesterday);
  const nextLevel = LEVELS.find((l) => !store.get<DailyResult | null>(dkey(kind, l), null)?.done);

  const view: ResultView | null = (() => {
    if (!info || !done) return null;
    const g = odd ? [] : gridOf(tries);
    if (mode === 'endless')
      return over
        ? { kind: 'endless-over', info, streak, best: store.get<number>(bestKey, 0), grid: g }
        : { kind: 'endless-win', info, tries: tries.length, max, streak, grid: g };
    if (kind === 'wers')
      return res.length >= 3
        ? { kind: 'wers-final', date: today, total: res.reduce((a, r) => a + r.pts, 0), grids: res.map((r) => r.g as GridCell[]) }
        : { kind: 'wers-round', info, win, tries: tries.length, max, grid: g };
    return {
      kind: 'daily',
      info,
      win,
      lostText: oddText || undefined,
      triesText: odd ? `${praiseTime(took ?? limit, limit)}! Trafione w ${num(took ?? limit)} s` : `${praise(tries.length, max)}! Trafione w ${tries.length}. próbie${kind === 'audio' ? ` · ${num(STEPS[tries.length - 1])} s` : ''}`,
      grid: g,
      streak: passa.live,
      best: passa.max,
      next: nextLevel ? { label: `Dalej: ${LEVEL_LOWER[nextLevel]}`, level: nextLevel } : undefined,
    };
  })();

  const onNext = () => {
    if (mode === 'endless') {
      if (over) start();
      else newRound(kind === 'niepasuje');
      return;
    }
    if (kind === 'wers' && res.length < 3) {
      setModal(null);
      setMsg('');
      if (LYRICS_ON) return dailyLyrics('wers', LEVELS[res.length], EMPTY_ROUND);
      setRound({ ...EMPTY_ROUND, item: dailyItem('wers', LEVELS[res.length], res.length) });
      return;
    }
    setModal(null);
  };

  const onCopy = async (): Promise<boolean> => {
    const k = KIND_LABEL[kind];
    let t: string;
    if (mode === 'endless') t = `bitdle · ${k} bez końca (${LEVEL_LOWER[lvl]})\nseria ${streak}`;
    else if (kind === 'wers')
      t = `bitdle · ${k} ${today}\n${res.reduce((a, r) => a + r.pts, 0)}/3\n${res.map((r) => (r.g as GridCell[]).map((x) => EMO[x]).join('')).join('\n')}`;
    else if (odd) t = `bitdle · ${k}? #${day.no} · ${LEVEL_LOWER[dlvl]}\n${tries[0]?.r === 'skip' ? '⬛ koniec czasu' : `${win ? '🟩' : '🟥'} ${num(took ?? limit)} s`}`;
    else t = `bitdle · ${k} #${day.no} · ${LEVEL_LOWER[dlvl]}\n${gridOf(tries).map((x) => EMO[x]).join('')}`;
    try {
      await navigator.clipboard.writeText(t + '\n' + location.href.split(/[?#]/)[0]);
      return true;
    } catch {
      return false;
    }
  };

  /* ---------- reszta widoku ---------- */
  const marks: Record<Level, LevelMark> = { easy: '', mid: '', hard: '' };
  if (mode === 'daily') {
    if (kind === 'wers') res.forEach((r, i) => (marks[LEVELS[i]] = r.pts ? 'ok' : 'bad'));
    else
      for (const l of LEVELS) {
        const sv = store.get<DailyResult | null>(dkey(kind, l), null);
        marks[l] = sv?.done ? (sv.win ? 'ok' : 'bad') : '';
      }
  }

  const skipLabel = last ? (
    kind === 'wers' ? 'Pokaż odpowiedź' : 'Pokaż tytuł'
  ) : kind === 'audio' ? (
    <>
      Pomiń
      <small>
        +{num(+(STEPS[step + 1] - STEPS[step]).toFixed(1))} s{tries.length === max - 3 ? ' i wykonawca' : tries.length === max - 2 ? ' i album' : ''}
      </small>
    </>
  ) : kind === 'okladka' ? (
    <>
      Pomiń<small>ostrzej</small>
    </>
  ) : kind === 'tekst' ? (
    <>
      Pomiń<small>+1 słowo</small>
    </>
  ) : (
    'Pomiń'
  );

  const toggleTheme = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const next = dark ? 'light' : 'dark';
    root.dataset.theme = next;
    store.set('theme', next);
  };

  const statsFor = (k: Kind): KindStats => {
    const st = store.get<Stats>('stats:' + k, EMPTY_STATS);
    let best = 0;
    for (const l of ['easy', 'mid', 'hard', 'mix']) best = Math.max(best, store.get<number>(`bestS:${k}:${l}`, 0));
    return { played: st.played, streak: liveStreak(st, today, day.yesterday), max: st.max || 0, endlessBest: best };
  };

  const pickThumbs = (() => {
    const g = groups();
    return [...g.keys()]
      .filter((ar) => !filter || [...filter].some((k) => k.startsWith(norm(ar) + '|')))
      .map((name) => ({ name, picture: artistImage(name) }));
  })();
  const pickText = !filter ? 'Wszyscy' : pickThumbs.map((t) => t.name).join(', ') || 'Nikt';

  // tryb bez żadnych tekstów: tylko „Już wkrótce”, bez wykonawców i poziomów
  const soon = !LYRICS_ON && ((kind === 'tekst' && !TEKST.length) || (kind === 'wers' && !WERSY.length));

  const emptyText =
    load === 'loading'
      ? { h: 'Ładuję tekst…', p: '' }
      : load === 'error'
        ? { h: 'Nie udało się pobrać tekstu', p: 'Sprawdź internet i spróbuj ponownie.' }
        : { h: 'Pusto', p: 'W tym wyborze nic nie ma. Zmień wykonawców albo albumy.' };

  const revealNext =
    mode === 'endless'
      ? { label: over ? 'Zagraj od nowa' : 'Następny', onClick: onNext }
      : kind === 'wers'
        ? res.length < 3
          ? { label: 'Następny wers', onClick: onNext }
          : undefined
        : nextLevel
          ? { label: `Dalej: ${LEVEL_LOWER[nextLevel]}`, onClick: () => setDlvl(nextLevel) }
          : undefined;

  const flameState = !passa.live ? 'out' : passa.last === today ? 'lit' : 'wait';
  const flameLabel = `Passa: ${passa.live} ${plural(passa.live, 'dzień', 'dni', 'dni')} z rzędu${flameState === 'wait' ? '. Traf coś dziś, żeby nie zgasła' : ''}`;

  // Audio: przed przedostatnim strzałem wykonawca, przed ostatnim także album
  const hints: { label: string; text: string }[] = [];
  if (kind === 'audio' && item && !done) {
    const t = item as Track;
    if (tries.length >= max - 2) hints.push({ label: 'Wykonawca', text: credit(t) });
    const album = t.album || t.from;
    if (tries.length >= max - 1)
      hints.push({
        label: 'Album',
        // album o tym samym tytule zdradziłby odpowiedź
        text: !album ? 'Singiel' : norm(album) === norm(t.title) ? `tytułowy utwór z albumu${t.albumYear ? ` z ${t.albumYear} roku` : ''}` : album,
      });
  }

  return (
    <div className={s.app} style={{ '--lv': LEVEL_COLOR[finaleLevel], '--on-lv': finaleLevel === 'hard' || finaleLevel === 'mix' ? '#f2f0ea' : '#151515' } as CSSProperties}>
      <TopBar onRules={() => setModal('rules')} onTheme={toggleTheme}>
        <Flame count={passa.live} state={flameState} label={flameLabel} fx={flameFx} />
      </TopBar>
      <ModeSwitch mode={mode} onChange={setMode} />
      <KindTabs kind={kind} onChange={setKind} />

      {mode === 'endless' && !soon && (
        <>
          <PickButton
            thumbs={pickThumbs.slice(0, 4)}
            sub={(() => {
              const n = sourceFor(kind).length;
              return `Wykonawcy · ${n} ${kind === 'okladka' ? plural(n, 'okładka', 'okładki', 'okładek') : plural(n, 'utwór', 'utwory', 'utworów')}`;
            })()}
            text={pickText}
            onClick={() => setModal('pick')}
          />
          <EndlessBar streak={streak} best={store.get<number>(bestKey, 0)} current={lvl} onPick={setLvl} />
        </>
      )}

      <main className={s.main}>
        {mode === 'daily' && !soon && (
          <DailyBar
            label={kind === 'wers' ? 'Wersy dnia' : kind === 'okladka' ? 'Okładka dnia' : kind === 'niepasuje' ? 'Czwórka dnia' : 'Utwór dnia'}
            dayNo={day.no}
            pretty={day.pretty}
            current={kind === 'wers' ? LEVELS[stage] : dlvl}
            marks={marks}
            onPick={kind === 'wers' ? undefined : setDlvl}
          />
        )}

        {soon ? (
          <p className={`disp ${s.soon}`}>Już wkrótce</p>
        ) : !item ? (
          <div className={s.stage}>
            <p className={s.empty}>{emptyText.h}</p>
            {emptyText.p && <p className={s.emptySub}>{emptyText.p}</p>}
            {load === 'error' && (
              <button type="button" className={s.retry} onClick={start}>
                Spróbuj ponownie
              </button>
            )}
          </div>
        ) : (
          <>
            <div className={s.stage}>
              {kind === 'audio' && (
                <AudioClue step={step} seed={item.title} playing={player.playing} onPlay={onPlay} progressRef={player.progressRef} />
              )}
              {cov && (
                <CoverClue
                  key={cov.cover}
                  src={coverUrl(cov)}
                  tries={tries.length}
                  done={done}
                  onError={() => setMsg('Nie udało się wczytać okładki. Sprawdź internet i odśwież stronę.')}
                />
              )}
              {odd && (
                <OddClue
                  key={odd.four.map((t) => t.title).join('|')}
                  q={odd}
                  limit={limit}
                  t0={round.t0}
                  done={done}
                  picked={tries[0]?.i ?? null}
                  took={took}
                  onStart={startClock}
                  onPick={pickOdd}
                  onTimeout={() => end(false, [{ r: 'skip', s: limit }])}
                />
              )}
              {kind === 'tekst' && <TekstClue words={words} max={max} tries={tries.length} done={done} />}
              {kind === 'wers' && (
                <WersClue line={(item as WersEntry).line} answer={(item as WersEntry).answer} tries={tries.length} done={done} win={win} />
              )}
            </div>

            <Hints rows={hints} />

            {odd && !done ? (
              // miejsce na „Następna”, żeby strona nie skakała
              mode === 'endless' && <div className={s.slot} />
            ) : odd && mode === 'endless' && win ? (
              <button type="button" className={s.next} onClick={onNext} autoFocus>
                <span>{oddText}</span>
                Następna
              </button>
            ) : done && info ? (
              <RevealCard status={oddText || undefined} info={info} win={win} tries={tries.length} max={max} onResult={() => setModal('result')} next={revealNext} />
            ) : (
              <GuessBar
                key={`${mode}:${kind}:${item.title}`}
                wers={kind === 'wers'}
                disabled={done}
                skipLabel={skipLabel}
                pool={guessPool}
                onGuess={onGuess}
                onSkip={onSkip}
                shakeKey={shakeKey}
              />
            )}
            <p className={s.msg} role="status">
              {msg}
            </p>

            {!odd && <History tries={tries} max={max} done={done} audio={kind === 'audio'} />}
          </>
        )}

        {kind !== 'audio' && item?.copyright && (
          <div className={s.src}>
            <span>{done ? item.copyright : 'Teksty: Musixmatch. Pełna nota o prawach pojawi się po rundzie.'}</span>
            {/* statystyki wyświetleń wymagane przez Musixmatch */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {item.pixel && <img src={item.pixel} alt="" width={1} height={1} />}
          </div>
        )}

        {kind === 'okladka' && (
          <div className={s.src}>
            <span>Okładki z Deezera.</span>
          </div>
        )}

        {kind === 'audio' && (
          <div className={s.src}>
            <span>Fragmenty z podglądów Deezera.</span>
          </div>
        )}
      </main>

      {finale && (
        <Finale
          info={finale}
          onDone={() => {
            setFinale(null);
            setModal('result');
          }}
        />
      )}

      {toast && <div className={s.toast}>{toast}</div>}

      {modal === 'rules' && <RulesModal onClose={() => setModal(null)} />}
      {modal === 'stats' && (
        <StatsModal stats={{ audio: statsFor('audio'), okladka: statsFor('okladka'), niepasuje: statsFor('niepasuje'), tekst: statsFor('tekst'), wers: statsFor('wers') }} onClose={() => setModal(null)} />
      )}
      {modal === 'confirm' && (
        <ConfirmModal
          wers={kind === 'wers'}
          onBack={() => setModal(null)}
          onGiveUp={() => {
            setModal(null);
            add({ r: 'skip' });
          }}
        />
      )}
      {modal === 'result' && view && (
        <ResultModal
          view={view}
          onClose={() => setModal(null)}
          onCopy={onCopy}
          onNext={onNext}
          onLevel={(l) => {
            setModal(null);
            setDlvl(l as Level);
          }}
        />
      )}
      {modal === 'pick' && (
        <PickerModal
          filter={filter}
          onClose={() => setModal(null)}
          onSave={(f) => {
            store.set('filter', f ? [...f] : null);
            setFilter(f);
            setModal(null);
            if (filterSig(f) === sig) start();
          }}
        />
      )}
    </div>
  );
}
