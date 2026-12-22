'use client';

import { useState } from 'react';

/** Obraz wprost z Deezera; bez adresu albo gdy się nie wczyta – inicjały. */
export default function Pic({ src, alt, lazy }: { src?: string; alt: string; lazy?: boolean }) {
  // pamiętamy zepsuty adres, a nie samo „zepsute”: nowy utwór dostaje nową szansę
  const [bad, setBad] = useState<string | null>(null);
  if (!src || bad === src) return <>{alt}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" referrerPolicy="no-referrer" loading={lazy ? 'lazy' : undefined} onError={() => setBad(src)} />;
}
