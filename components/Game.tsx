'use client';

import { useState, type CSSProperties } from 'react';
import { LEVEL_COLOR, STEPS, TEKST_LIMIT, WERS_TRIES } from '@/lib/constants';
import { LIB, TEKST, WERSY } from '@/lib/data';
import type { DailyPicks } from '@/lib/pick';
import { store, EMPTY_STATS, type Stats } from '@/lib/storage';
import { num } from '@/lib/text';
import type { DayInfo, EndlessLevel, Kind, Level, Mode, Try } from '@/lib/types';
import TopBar from './TopBar';
import { KindTabs, ModeSwitch } from './Tabs';
import { DailyBar, EndlessBar, type LevelMark } from './Levels';
import PickButton from './PickButton';
import AudioClue from './game/AudioClue';
import TekstClue from './game/TekstClue';
import WersClue from './game/WersClue';
import GuessBar from './game/GuessBar';
import History from './game/History';
import { RulesModal, StatsModal, type KindStats } from './modals/InfoModals';
import s from './Game.module.css';

type ModalName = null | 'rules' | 'stats';

const NO_MARKS: Record<Level, LevelMark> = { easy: '', mid: '', hard: '' };

export default function Game({ day, picks }: { day: DayInfo; picks: DailyPicks }) {
  const [mode, setMode] = useState<Mode>('daily');
  const [kind, setKind] = useState<Kind>('audio');
  const [dlvl, setDlvl] = useState<Level>('easy');
  const [lvl, setLvl] = useState<EndlessLevel>('easy');
  const [modal, setModal] = useState<ModalName>(null);

  // Etap 1: pusta runda (bez prób) – mechanika w etapie 2.
  const tries: Try[] = [];
  const done = false;
  const step = Math.min(tries.length, STEPS.length - 1);

  const curLevel: EndlessLevel = mode === 'daily' ? (kind === 'wers' ? 'easy' : dlvl) : lvl;

  const track = LIB.tracks.find((t) => t.id === picks.audio[dlvl]) || LIB.tracks[0];
  const tekst = TEKST[picks.tekst[dlvl] ?? 0];
  const wers = WERSY[picks.wers[0] ?? 0];
  const words = tekst.text.split(/\s+/);
  const max = kind === 'wers' ? WERS_TRIES : kind === 'tekst' ? Math.min(words.length, TEKST_LIMIT) : STEPS.length;

  const last = !done && tries.length === max - 1;
  const skipLabel = last ? (
    kind === 'wers' ? 'Pokaż odpowiedź' : 'Pokaż tytuł'
  ) : kind === 'audio' ? (
    <>
      Pomiń<small>+{num(+(STEPS[step + 1] - STEPS[step]).toFixed(1))} s</small>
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
    const best = Math.max(...(['easy', 'mid', 'hard', 'mix'] as const).map((l) => store.get<number>(`bestS:${k}:${l}`, 0)));
    return { played: st.played, streak: st.streak, max: st.max || 0, endlessBest: best };
  };

  const pool = LIB.tracks.map((t) => ({ title: t.title, artist: t.artist }));

  return (
    <div className={s.app} style={{ '--lv': LEVEL_COLOR[curLevel] } as CSSProperties}>
      <TopBar onRules={() => setModal('rules')} onStats={() => setModal('stats')} onTheme={toggleTheme} />
      <ModeSwitch mode={mode} onChange={setMode} />
      <KindTabs kind={kind} onChange={setKind} />

      {mode === 'endless' && (
        <>
          <PickButton
            thumbs={LIB.artists.map((name) => ({ name }))}
            sub={`Wykonawcy · ${LIB.tracks.length} utworów`}
            text="Wszyscy"
            onClick={() => {}}
          />
          <EndlessBar streak={0} best={0} current={lvl} onPick={setLvl} />
        </>
      )}

      <main className={s.main}>
        {mode === 'daily' && (
          <DailyBar
            label={kind === 'wers' ? 'Wersy dnia' : 'Utwór dnia'}
            dayNo={day.no}
            pretty={day.pretty}
            current={kind === 'wers' ? 'easy' : dlvl}
            marks={NO_MARKS}
            onPick={kind === 'wers' ? undefined : setDlvl}
          />
        )}

        <div className={s.stage}>
          {kind === 'audio' && <AudioClue step={step} seed={track.title} playing={false} onPlay={() => {}} />}
          {kind === 'tekst' && <TekstClue words={words} max={max} tries={tries.length} done={done} />}
          {kind === 'wers' && <WersClue line={wers.line} answer={wers.answer} tries={tries.length} done={done} win={false} />}
        </div>

        <GuessBar
          wers={kind === 'wers'}
          disabled={done}
          skipLabel={skipLabel}
          pool={pool}
          onGuess={() => false}
          onSkip={() => {}}
          shakeKey={0}
        />
        <p className={s.msg} role="status" />

        <History tries={tries} max={max} done={done} audio={kind === 'audio'} />

        {kind === 'audio' && (
          <div className={s.src}>
            <span>Na razie lecą demówki z przeglądarki.</span>
          </div>
        )}
      </main>

      {modal === 'rules' && <RulesModal onClose={() => setModal(null)} />}
      {modal === 'stats' && (
        <StatsModal
          stats={{ audio: statsFor('audio'), tekst: statsFor('tekst'), wers: statsFor('wers') }}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
