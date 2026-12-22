import s from './Flame.module.css';

/** lit = dziś już trafione, wait = passa trwa, ale dziś jeszcze nic nie trafione, out = brak passy. */
export type FlameState = 'lit' | 'wait' | 'out';
interface Props {
  count: number;
  state: FlameState;
  label: string;
  /** Rośnie o 1, gdy passa się wydłuża: ogień bucha. */
  fx: number;
}

/** Ogień wycięty z papieru z passą: dni z rzędu z trafieniem. Rośnie od 3 i od 7. */
export default function Flame({ count, state, label, fx }: Props) {
  const size = count >= 7 ? s.xl : count >= 3 ? s.md : '';
  return (
    <div className={`${s.flame} ${s[state]} ${size}`} role="img" aria-label={label} title={label}>
      <span key={fx} className={`${s.box} ${fx ? s['fx-up'] : ''}`} aria-hidden="true">
        <svg viewBox="0 0 24 28">
          <path className={s.o} d="M11 1l6 7.5L18.5 6 22 14.5 20.5 22 15.5 27h-7L3 22.5 2 15l3.5-6L8 11.5z" />
          <path className={s.i} d="M12.5 11.5L16.5 18l-.8 5.5L13 27h-3l-2.8-3.8L7.5 18l2 1.5z" />
        </svg>
        {(count >= 7 || fx > 0) && (
          <>
            <i className={s.sp} />
            <i className={s.sp} />
            <i className={s.sp} />
          </>
        )}
      </span>
      <b key={`n${fx}`} className={fx ? s.bump : ''} aria-hidden="true">
        {count}
      </b>
    </div>
  );
}
