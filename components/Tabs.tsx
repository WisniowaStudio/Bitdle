import { KIND_LABEL } from '@/lib/constants';
import type { Kind, Mode } from '@/lib/types';
import s from './Tabs.module.css';

export function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const items: [Mode, string][] = [
    ['daily', 'Codzienna'],
    ['endless', 'Bez końca'],
  ];
  return (
    <div className={s.modes} role="group" aria-label="Tryb gry">
      {items.map(([v, label]) => (
        <button key={v} type="button" className="disp" aria-pressed={mode === v} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function KindTabs({ kind, onChange }: { kind: Kind; onChange: (k: Kind) => void }) {
  return (
    <div className={s.kinds} role="group" aria-label="Rodzaj rozgrywki">
      {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
        <button key={k} type="button" aria-pressed={kind === k} onClick={() => onChange(k)}>
          {KIND_LABEL[k]}
        </button>
      ))}
    </div>
  );
}
