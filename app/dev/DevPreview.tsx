'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import RevealCard from '@/components/game/RevealCard';
import ResultModal, { type ResultView } from '@/components/modals/ResultModal';
import { ConfirmModal } from '@/components/modals/InfoModals';
import History from '@/components/game/History';
import s from '@/components/Game.module.css';

const info = { title: 'Szary poranek', artist: 'Demo MC', feat: [], album: 'Blok' };

const VIEWS: Record<string, ResultView> = {
  daily: { kind: 'daily', info, win: true, triesText: 'Trafione w 3. próbie · 1 s', grid: ['wrong', 'skip', 'ok', '', '', ''], streak: 1, best: 1, next: { label: 'Dalej: średni', level: 'mid' } },
  over: { kind: 'endless-over', info, streak: 4, best: 6, grid: ['half', 'wrong', 'skip', 'wrong', 'wrong', 'skip'] },
  wers: { kind: 'wers-final', date: '2026-12-21', total: 2, grids: [['ok', '', '', ''], ['wrong', 'ok', '', ''], ['wrong', 'skip', 'wrong', 'wrong']] },
};

export default function DevPreview() {
  const [v, setV] = useState<string>('');
  useEffect(() => setV(new URLSearchParams(location.search).get('v') || 'reveal'), []);
  return (
    <div className={s.app} style={{ '--lv': '#16a34a', paddingTop: 30 } as CSSProperties}>
      <main className={s.main}>
        <RevealCard info={info} win tries={3} max={6} onResult={() => {}} next={{ label: 'Dalej: średni', onClick: () => {} }} />
        <History
          audio
          done
          max={6}
          tries={[
            { r: 'wrong', label: 'Ksero · Tramwaj 17' },
            { r: 'half', label: 'Demo MC · Klatka B' },
            { r: 'skip' },
            { r: 'ok', label: 'Demo MC · Szary poranek' },
          ]}
        />
      </main>
      {VIEWS[v] && <ResultModal view={VIEWS[v]} onClose={() => {}} onCopy={async () => true} onNext={() => {}} onLevel={() => {}} />}
      {v === 'confirm' && <ConfirmModal wers={false} onBack={() => {}} onGiveUp={() => {}} />}
    </div>
  );
}
