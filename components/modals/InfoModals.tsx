import { KIND_LABEL, TEKST_LIMIT } from '@/lib/constants';
import type { Kind } from '@/lib/types';
import Modal from './Modal';
import s from './Modal.module.css';

export function RulesModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal onClose={onClose} label="Zasady">
      <div className={s.rules}>
        <h2>Zasady</h2>
        <p className={s.k}>Codziennie ten sam utwór dla wszystkich. W trybie bez końca masz jedno życie.</p>
        <h3>Audio</h3>
        <p>
          Słuchasz fragmentu utworu: najpierw <b>0,1 s</b>, potem 0,5, 1, 2, 5 i 15 s. Każde pominięcie albo pomyłka
          wydłuża fragment. Przed
          przedostatnim strzałem pokazujemy wykonawcę, a przed ostatnim także album. Żółty znaczy dobry wykonawca, zły utwór.
        </p>
        <h3>Okładka</h3>
        <p>
          Zgadujesz album albo singiel po rozpikselowanej okładce. Masz 6 prób, a każde pudło albo pominięcie ją wyostrza.
          Trudność zależy od popularności wydania.
        </p>
        <h3>Który nie pasuje</h3>
        <p>
          Widzisz cztery tytuły. Trzy to numery jednego wykonawcy, czwarty nagrał kto inny. Wskaż go, zanim skończy się czas:
          <b> 10 s</b> na łatwym, <b>7 s</b> na średnim i <b>5 s</b> na trudnym (w Mixie 7 s). Masz jedną próbę, a zegar rusza
          po kliknięciu Start.
        </p>
        <h3>Tekst</h3>
        <p>Fragment tekstu odsłania się słowo po słowie, maksymalnie {TEKST_LIMIT} słów. Zgadnij tytuł jak najszybciej.</p>
        <h3>Dokończ wers</h3>
        <p>
          Wpisz brakujące słowa. Codziennie trzy wersy: łatwy, średni, trudny. Masz 4 próby. Każda pomyłka albo pominięcie
          odsłania podpowiedź w luce: najpierw liczbę słów, potem liczbę liter, potem pierwsze litery. Literówki i brak
          polskich znaków są wybaczane.
        </p>
        <h3>Passa</h3>
        <p>
          Liczba przy ogniu to dni z rzędu, w które trafiasz co najmniej jedną rzecz w dowolnym trybie. Sam kontur płomienia
          znaczy, że dziś jeszcze nic nie trafiłeś.
        </p>
        <h3>Trudność</h3>
        <p>Zależy od popularności utworu: łatwy to największe hity.</p>
        <h3>Bez końca</h3>
        <p>
          Zgaduj utwór za utworem. Jedna nietrafiona runda kończy grę, a liczy się najdłuższa seria. Mix losuje utwory ze
          wszystkich poziomów naraz.
        </p>
        <div className={s.acts}>
          <button type="button" className={s.p} data-primary onClick={onClose}>
            Gram
          </button>
        </div>
      </div>
    </Modal>
  );
}

export interface KindStats {
  played: number;
  streak: number;
  max: number;
  endlessBest: number;
}

export function StatsModal({ stats, onClose }: { stats: Record<Kind, KindStats>; onClose: () => void }) {
  return (
    <Modal onClose={onClose} label="Statystyki">
      <h2>Statystyki</h2>
      {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
        <section key={k}>
          <h3>{KIND_LABEL[k]}</h3>
          <div className={s.stat}>
            <div>
              <b>{stats[k].played}</b>
              <span>zagrane</span>
            </div>
            <div>
              <b>{stats[k].streak}</b>
              <span>seria dni</span>
            </div>
            <div>
              <b>{stats[k].max}</b>
              <span>rekord serii</span>
            </div>
          </div>
          <p className={s.k}>Rekord serii w trybie bez końca: {stats[k].endlessBest}</p>
        </section>
      ))}
      <div className={s.acts}>
        <button type="button" className={s.p} data-primary onClick={onClose}>
          Zamknij
        </button>
      </div>
    </Modal>
  );
}

/** Potwierdzenie ostatniej próby, żeby nie przegrać przez missclick. */
export function ConfirmModal({ wers, onBack, onGiveUp }: { wers: boolean; onBack: () => void; onGiveUp: () => void }) {
  const w = wers ? 'odpowiedź' : 'tytuł';
  return (
    <Modal onClose={onBack} label={`Pokazać ${w}?`}>
      <h2>Pokazać {w}?</h2>
      <p className={s.k} style={{ margin: '6px 0 0' }}>
        To twoja ostatnia próba. Jeśli pominiesz, runda się skończy i zobaczysz {w}.
      </p>
      <div className={s.acts}>
        <button type="button" className={s.s} onClick={onBack}>
          Wróć do gry
        </button>
        <button type="button" className={s.p} data-primary onClick={onGiveUp}>
          Pokaż {w}
        </button>
      </div>
    </Modal>
  );
}
