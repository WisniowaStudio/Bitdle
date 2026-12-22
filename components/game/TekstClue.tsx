import s from './Clue.module.css';

interface Props {
  words: string[];
  /** Liczba prób w rundzie (= limit słów). */
  max: number;
  tries: number;
  done: boolean;
}

/** Fragment tekstu odsłaniany po jednym słowie. */
export default function TekstClue({ words, max, tries, done }: Props) {
  const n = done ? words.length : Math.min(tries + 1, max);
  const shown = words.slice(0, n);
  const more = n < words.length;
  return (
    <>
      <div className={s.quote}>
        „
        {shown.map((w, i) => (
          <span key={i}>
            {i > 0 && ' '}
            {/* nowe słowo wskakuje animacją przy zamontowaniu */}
            <span className={s.w}>
              {w}
              {i === n - 1 && more && <span className={s.el}>…</span>}
            </span>
          </span>
        ))}
        {!more && '”'}
      </div>
      <div className={s.dots} aria-hidden="true">
        {Array.from({ length: max }, (_, i) => (
          <i key={i} className={i < n - 1 || (done && i < n) ? s.dOn : i === n - 1 ? s.dNow : ''} />
        ))}
      </div>
      <p className={s.sub}>
        {done ? 'Cały fragment.' : `Słowo ${Math.min(n, max)} z ${max}. Każde pudło dokłada następne.`}
      </p>
    </>
  );
}
