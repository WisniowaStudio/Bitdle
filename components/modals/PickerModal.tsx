'use client';

import { useMemo, useState } from 'react';
import { collage } from '@/lib/covers';
import { LIB } from '@/lib/data';
import { akey, allKeys, allowedBy, artistImage, groups } from '@/lib/filter';
import { initials, plural } from '@/lib/text';
import Modal, { CloseX } from './Modal';
import m from './Modal.module.css';
import s from './Picker.module.css';

const CHK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="m5 12 5 5 9-10" />
  </svg>
);
const DASH = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 12h12" />
  </svg>
);

/** Obraz wprost z Deezera; bez adresu albo przy błędzie – inicjały. */
function Img({ src, alt, className }: { src?: string; alt: string; className: string }) {
  const [bad, setBad] = useState(false);
  return (
    <span className={className}>
      {src && !bad ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setBad(true)} />
      ) : (
        alt
      )}
    </span>
  );
}

/** Single i Featy: mozaika z okładek zamiast jednej ikonki. */
function Collage({ artist, album }: { artist: string; album: 'Single' | 'Featy' }) {
  const srcs = useMemo(() => collage(artist, album), [artist, album]);
  const letter = album === 'Featy' ? 'ft.' : 'S';
  if (!srcs.length) return <span className={`${s.cover} ${s.spec}`}>{letter}</span>;
  if (srcs.length === 1) return <Img src={srcs[0]} alt={letter} className={s.cover} />;
  return (
    <span className={`${s.cover} ${s.mosaic}`}>
      {srcs.map((src, i) => (
        <Img key={i} src={src} alt="" className={s.piece} />
      ))}
    </span>
  );
}

interface Props {
  filter: Set<string> | null;
  onClose: () => void;
  onSave: (f: Set<string> | null) => void;
}

/** Wybór jak w 47dle: najpierw wykonawcy, strzałką wchodzisz w albumy, single i featy. */
export default function PickerModal({ filter, onClose, onSave }: Props) {
  const g = useMemo(groups, []);
  const all = useMemo(allKeys, []);
  const [sel, setSel] = useState<Set<string>>(() => new Set(filter || all));
  const [open, setOpen] = useState<string | null>(null);

  const keysOfArtist = (ar: string) => (g.get(ar) || []).map((x) => akey(ar, x.album));
  const toggle = (keys: string[], on: boolean) =>
    setSel((prev) => {
      const n = new Set(prev);
      keys.forEach((k) => (on ? n.add(k) : n.delete(k)));
      return n;
    });

  const count = LIB.tracks.filter(allowedBy(sel)).length;
  const save = () => onSave(sel.size === all.length ? null : sel);

  let head: React.ReactNode;
  let tiles: React.ReactNode;
  let bulk: { label: string; run: () => void };

  if (!open) {
    head = (
      <>
        <h2>Wybierz wykonawców</h2>
        <p className={m.k}>Kliknij kartę, żeby zaznaczyć wykonawcę, a strzałkę, żeby wybrać jego albumy.</p>
      </>
    );
    tiles = [...g].map(([ar, list]) => {
      const ks = keysOfArtist(ar);
      const on = ks.filter((k) => sel.has(k)).length;
      const st = on === ks.length ? 'all' : on ? 'part' : '';
      const n = list.reduce((a, b) => a + b.count, 0);
      const albums = list.filter((x) => x.album !== 'Single' && x.album !== 'Featy').length;
      return (
        <div key={ar} className={`${s.tile} ${s.at} ${st ? s.on : ''}`}>
          <button type="button" className={s.tb} aria-pressed={st === 'all'} onClick={() => toggle(ks, st !== 'all')}>
            <Img src={artistImage(ar)} alt={initials(ar)} className={s.cover} />
            <span className={`${s.tick} ${st === 'all' ? s.all : st === 'part' ? s.part : ''}`}>{st === 'part' ? DASH : CHK}</span>
          </button>
          <div className={s.tf}>
            <div>
              <b>{ar}</b>
              <small>
                {on && on < ks.length ? `${on}/${ks.length} zazn.` : `${albums} alb.`} · {n} utw.
              </small>
            </div>
            <button type="button" className={s.go} onClick={() => setOpen(ar)} aria-label={`Albumy: ${ar}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
      );
    });
    bulk = sel.size === all.length ? { label: 'Odznacz wszystkich', run: () => setSel(new Set()) } : { label: 'Zaznacz wszystkich', run: () => setSel(new Set(all)) };
  } else {
    const ks = keysOfArtist(open);
    head = (
      <>
        <button type="button" className={s.back} onClick={() => setOpen(null)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 6-6 6 6 6" />
          </svg>
          Wykonawcy
        </button>
        <h2>{open}</h2>
        <p className={m.k}>Wybierz albumy, single i featy.</p>
      </>
    );
    tiles = (g.get(open) || []).map((x) => {
      const k = akey(open, x.album);
      const on = sel.has(k);
      const sub = x.album === 'Featy' ? 'gościnnie · ' : x.album === 'Single' ? 'poza albumami · ' : x.year ? `${x.year} · ` : '';
      return (
        <button key={k} type="button" className={`${s.tile} ${on ? s.on : ''}`} aria-pressed={on} onClick={() => toggle([k], !on)}>
          {x.album === 'Single' || x.album === 'Featy' ? (
            <Collage artist={open} album={x.album} />
          ) : (
            <Img src={x.image} alt={initials(x.album)} className={s.cover} />
          )}
          <b>{x.album}</b>
          <small>
            {sub}
            {x.count} utw.
          </small>
          <span className={`${s.tick} ${on ? s.all : ''}`}>{CHK}</span>
        </button>
      );
    });
    bulk = ks.every((k) => sel.has(k)) ? { label: 'Odznacz wszystko', run: () => toggle(ks, false) } : { label: 'Zaznacz wszystko', run: () => toggle(ks, true) };
  }

  return (
    <Modal onClose={onClose} label="Wybór wykonawców" wide>
      <div className={s.ph}>
        <div>{head}</div>
        <CloseX onClick={onClose} />
      </div>
      <div className={s.bar}>
        <button type="button" onClick={bulk.run}>
          {bulk.label}
        </button>
      </div>
      <div className={s.tiles}>{tiles}</div>
      <div className={s.pf}>
        <p className={s.note}>Zmiana wyboru zaczyna nową serię.</p>
        <div className={s.row}>
          <div>
            <b>
              {count} {plural(count, 'utwór', 'utwory', 'utworów')}
            </b>
            <small>
              {sel.size} z {all.length} zaznaczonych
            </small>
          </div>
          <button type="button" data-primary onClick={save} disabled={!count}>
            Zagraj
          </button>
        </div>
      </div>
    </Modal>
  );
}
