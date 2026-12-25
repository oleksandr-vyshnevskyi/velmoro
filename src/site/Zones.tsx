import { useState } from 'react'
import { type PhotoName, src, srcSet } from './photos'

const ZONES: { name: string; text: string; photo: PhotoName; alt: string; pos: string }[] = [
  { name: 'Fotele i kanapa', text: 'Odkurzam siedzenia i pod fotelami.', photo: 'seats', alt: 'Czysta tylna kanapa auta', pos: '50% 60%' },
  { name: 'Sierść i okruchy', text: 'Z foteli, dywaników i bagażnika.', photo: 'dogs', alt: 'Dwa psy wyglądają przez okno auta', pos: '56% 60%' },
  { name: 'Kokpit i plastiki', text: 'Ścieram kurz z deski, nawiewów i schowków.', photo: 'brush', alt: 'Czyszczenie deski rozdzielczej pędzlem', pos: '58% 50%' },
  { name: 'Kierownica i przyciski', text: 'Czyszczę to, czego dotykasz codziennie.', photo: 'wheel', alt: 'Wycieranie kierownicy ściereczką z mikrofibry', pos: '50% 70%' },
  { name: 'Szyby od środka', text: 'Bez smug i odcisków palców.', photo: 'glass', alt: 'Czyste szyby i dach panoramiczny od środka', pos: '45% 0%' },
]

export const Zones = () => {
  const [zone, setZone] = useState(0)
  return (
    <section id="zakres" className="zones">
      <div className="zones-photo">
        {ZONES.map((z, i) => (
          <img key={z.name} src={src(z.photo)} srcSet={srcSet(z.photo)} sizes="(max-width: 900px) 100vw, 50vw" alt={i === zone ? z.alt : ''} loading="lazy" style={{ objectPosition: z.pos, opacity: i === zone ? 1 : 0 }} />
        ))}
      </div>
      <div className="zones-list">
        <h2>Co sprzątam</h2>
        {ZONES.map((z, i) => (
          <button key={z.name} type="button" aria-pressed={i === zone} onClick={() => setZone(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setZone(i)}>
            <strong>{z.name}</strong>
            <span>{z.text}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
