import { STEPS } from '@/lib/constants';
import { num } from '@/lib/text';
import type { Try } from '@/lib/types';
import s from './History.module.css';

const STATUS: Record<Try['r'], string> = {
  ok: 'trafione',
  wrong: 'pudło',
  half: 'dobry wykonawca',
  skip: '',
};

interface Props {
  tries: Try[];
  max: number;
  done: boolean;
  /** Audio: puste wiersze na wszystkie próby i długość fragmentu przy statusie. */
  audio: boolean;
}

/** „STRZAŁY”: historia jak lista utworów na tylnej okładce płyty. */
export default function History({ tries, max, done, audio }: Props) {
  const show = audio || tries.length > 0;
  const n = Math.min(tries.length + (done ? 0 : 1), max);
  const count = audio ? max : tries.length;

  return (
    <>
      {show && (
        <div className={s.head}>
          <h2>Strzały</h2>
          <span>{done ? 'koniec rundy' : `próba ${n} z ${max}`}</span>
        </div>
      )}
      <ol className={s.rows}>
        {Array.from({ length: count }, (_, i) => {
          const t = tries[i];
          const no = <span className={s.no}>{i + 1}</span>;
          if (!t)
            return (
              <li key={i} className={i === tries.length && !done ? s.cur : s.empty}>
                {no}
                <span className={s.tx} />
              </li>
            );
          const note = [STATUS[t.r], audio ? `${num(STEPS[i])} s` : ''].filter(Boolean).join(' · ');
          return (
            <li key={i} className={`${s[t.r]} ${i === tries.length - 1 ? s.fresh : ''}`}>
              {no}
              <span className={s.tx}>
                <span className={s.lb}>{t.r === 'skip' ? 'Pominięte' : t.label}</span>
              </span>
              {note && <small>{note}</small>}
            </li>
          );
        })}
      </ol>
    </>
  );
}
