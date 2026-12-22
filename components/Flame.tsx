import s from './Flame.module.css';

/** lit = pali się, wait = seria trwa, ale dziś jeszcze nic nie trafione, out = brak serii. */
export type FlameState = 'lit' | 'wait' | 'out';
export interface FlameFx {
  type: 'up' | 'out';
  id: number;
}

interface Props {
  count: number;
  state: FlameState;
  label: string;
  /** Jednorazowy efekt po rundzie: buchnięcie albo zgaśnięcie. */
  fx: FlameFx | null;
  onClick: () => void;
}

/** Ogień wycięty z papieru z aktualną serią. Rośnie od 3 i od 7. */
export default function Flame({ count, state, label, fx, onClick }: Props) {
  const size = count >= 7 ? s.xl : count >= 3 ? s.md : '';
  return (
    <button type="button" className={`${s.flame} ${s[state]} ${size}`} onClick={onClick} aria-label={label} title={label}>
      <span key={fx?.id ?? 0} className={`${s.box} ${fx ? s['fx-' + fx.type] : ''}`} aria-hidden="true">
        <svg viewBox="0 0 24 28">
          <path className={s.o} d="M11 1l6 7.5L18.5 6 22 14.5 20.5 22 15.5 27h-7L3 22.5 2 15l3.5-6L8 11.5z" />
          <path className={s.i} d="M12.5 11.5L16.5 18l-.8 5.5L13 27h-3l-2.8-3.8L7.5 18l2 1.5z" />
        </svg>
        {(count >= 7 || fx?.type === 'up') && (
          <>
            <i className={s.sp} />
            <i className={s.sp} />
            <i className={s.sp} />
          </>
        )}
        {fx?.type === 'out' && <i className={s.smoke} />}
      </span>
      <b key={`n${fx?.id ?? 0}`} className={fx?.type === 'up' ? s.bump : ''} aria-hidden="true">
        {count}
      </b>
    </button>
  );
}
