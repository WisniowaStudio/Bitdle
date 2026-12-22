import s from './Hints.module.css';

/** Audio: przed przedostatnim strzałem wykonawca, przed ostatnim także album. */
export default function Hints({ rows }: { rows: { label: string; text: string }[] }) {
  if (!rows.length) return null;
  return (
    <dl className={s.hints} aria-live="polite">
      {rows.map((r) => (
        <div key={r.label}>
          <dt>{r.label}</dt>
          <dd>{r.text}</dd>
        </div>
      ))}
    </dl>
  );
}
