import s from './Clue.module.css';

interface Props {
  line: string;
  answer: string;
  /** Liczba wykorzystanych prób (0–4). */
  tries: number;
  done: boolean;
  win: boolean;
}

const INFO = [
  'Pudło albo pominięcie odsłania podpowiedź w luce.',
  'Masz już liczbę słów.',
  'Masz już liczbę liter.',
  'Masz pierwsze litery. Ostatnia szansa.',
];

/** Luka: start → liczba słów → liczba liter → pierwsze litery → odpowiedź. */
function Gap({ answer, tries, done, win }: Omit<Props, 'line'>) {
  const ws = answer.split(' ');
  if (done) return <span className={`${s.gap} ${win ? s.won : s.lost}`}>{answer}</span>;
  if (tries === 0) return <span className={s.gap}>&nbsp;</span>;
  if (tries === 1)
    return (
      <span className={s.gapw} aria-label={`Liczba słów: ${ws.length}`}>
        {ws.map((_, i) => (
          <span key={i} className={s.wd}>
            <b className={s.blank} />
          </span>
        ))}
      </span>
    );
  return (
    <span className={s.gapw} aria-label="Brakujące słowa">
      {ws.map((w, wi) => (
        <span key={wi} className={s.wd}>
          {[...w].map((ch, i) => {
            const on = tries >= 3 && i === 0;
            return (
              <i key={i} className={on ? s.on : ''}>
                {on ? ch : ''}
              </i>
            );
          })}
        </span>
      ))}
    </span>
  );
}

export default function WersClue({ line, answer, tries, done, win }: Props) {
  const info = done ? '' : INFO[Math.min(tries, 3)];
  return (
    <>
      <div className={s.verse}>
        {line} <Gap answer={answer} tries={tries} done={done} win={win} />
      </div>
      {info && <p className={s.sub}>{info}</p>}
    </>
  );
}
