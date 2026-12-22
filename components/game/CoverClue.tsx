'use client';

import { useEffect, useRef, useState } from 'react';
import { GRIDS } from '@/lib/covers';
import s from './CoverClue.module.css';

interface Props {
  src: string;
  tries: number;
  done: boolean;
  onError: () => void;
}

const SIZE = 640;

/** Okładka z Deezera zmniejszona do kilku pikseli i powiększona bez wygładzania. */
export default function CoverClue({ src, tries, done, onError }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const fail = useRef(onError);
  fail.current = onError;
  const step = Math.min(tries, GRIDS.length - 1);

  useEffect(() => {
    let live = true;
    const el = new Image();
    el.referrerPolicy = 'no-referrer';
    el.onload = () => live && setImg(el);
    el.onerror = () => live && fail.current();
    el.src = src;
    return () => {
      live = false;
    };
  }, [src]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!img || !ctx) return;
    if (done) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, 0, 0, SIZE, SIZE);
      return;
    }
    const n = GRIDS[step];
    // zmniejszamy połówkami, żeby pole miało średni kolor, a nie przypadkowy piksel
    let from: CanvasImageSource = img;
    for (let w = 512; ; w = Math.max(n, w / 2)) {
      const c = document.createElement('canvas');
      c.width = c.height = Math.round(w);
      const x = c.getContext('2d')!;
      x.imageSmoothingQuality = 'high';
      x.drawImage(from, 0, 0, c.width, c.height);
      from = c;
      if (w <= n) break;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(from, 0, 0, SIZE, SIZE);
  }, [img, step, done]);

  return (
    <>
      <canvas
        ref={canvas}
        className={s.cover}
        width={SIZE}
        height={SIZE}
        role="img"
        aria-label={done ? 'Okładka' : `Rozpikselowana okładka, ostrość ${step + 1} z ${GRIDS.length}`}
      />
      <div className={s.dots} aria-hidden="true">
        {GRIDS.map((_, i) => (
          <i key={i} className={done || i < step ? s.on : i === step ? s.now : ''} />
        ))}
      </div>
      {!done && <p className={s.sub}>Jaki to album albo singiel? Każde pudło wyostrza okładkę.</p>}
    </>
  );
}
