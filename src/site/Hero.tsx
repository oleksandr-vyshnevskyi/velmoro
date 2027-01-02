import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { Logo, Phone } from './icons'
import { type PhotoName, src, srcSet } from './photos'

const SLIDES: { name: PhotoName; alt: string; pos: string }[] = [
  { name: 'brush', alt: 'Czyszczenie deski rozdzielczej pędzlem', pos: '58% 50%' },
  { name: 'wheel', alt: 'Wycieranie kierownicy ściereczką z mikrofibry', pos: '50% 70%' },
  { name: 'console', alt: 'Wycieranie konsoli środkowej ściereczką', pos: '40% 50%' },
  { name: 'foam', alt: 'Czyszczenie kokpitu miękkim pędzlem', pos: '52% 50%' },
  { name: 'seats', alt: 'Czysta tylna kanapa auta', pos: '50% 60%' },
]

type Props = { phone: { href: string; text: string }; low: number; works: boolean; reviews: boolean }

export const Hero = ({ phone, low, works, reviews }: Props) => {
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const [ready, setReady] = useState(false)
  const start = useRef<number | null>(null)

  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setPaused(mq.matches)
    if (mq.matches) sync()
    mq.addEventListener('change', sync)
    const timer = setTimeout(() => setReady(true), 1200)
    return () => {
      mq.removeEventListener('change', sync)
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (paused) return
    const timer = setInterval(() => {
      if (!document.hidden) setSlide((i) => (i + 1) % SLIDES.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [paused, slide])

  const go = (i: number) => {
    setReady(true)
    setSlide((i + SLIDES.length) % SLIDES.length)
  }

  const down = (e: PointerEvent) => {
    start.current = e.pointerType === 'touch' && !(e.target as Element).closest('a, button') ? e.clientX : null
  }

  const up = (e: PointerEvent) => {
    if (start.current === null) return
    const move = e.clientX - start.current
    start.current = null
    if (Math.abs(move) > 45) go(slide + (move < 0 ? 1 : -1))
  }

  return (
    <div id="start" className="hero dark" onPointerDown={down} onPointerUp={up}>
      {SLIDES.map((s, i) =>
        i === 0 || ready ? (
          <img
            key={s.name}
            src={src(s.name)}
            srcSet={srcSet(s.name)}
            sizes="(max-width: 760px) 1200px, 100vw"
            alt={i === slide ? s.alt : ''}
            draggable={false}
            fetchPriority={i === 0 ? 'high' : 'low'}
            style={{ objectPosition: s.pos, opacity: i === slide ? 1 : 0 }}
          />
        ) : null,
      )}
      <div className="hero-shade" aria-hidden="true" />
      <header>
        <a href="#start" className="hero-logo">
          <Logo />
        </a>
        <nav aria-label="Menu">
          <a href="#cena">Cena</a>
          <a href="#zakres">Co sprzątam</a>
          {works && <a href="#efekty">Efekty</a>}
          {reviews && <a href="#opinie">Opinie</a>}
          <a href="#pytania">Pytania</a>
          <a href="#kontakt">Kontakt</a>
        </nav>
        <a className="hero-phone" href={phone.href}>
          {phone.text}
        </a>
      </header>
      <div className="hero-body">
        <h1>Sprzątanie wnętrza auta z dojazdem</h1>
        <div className="hero-row">
          <p>Mobilne czyszczenie wnętrza samochodu: odkurzanie, czyszczenie elementów plastikowych i mycie szyb od środka. Przyjeżdżam do Ciebie w całej Warszawie.</p>
          <div className="hero-actions">
            <a className="btn press" href="#cena">
              Policz cenę, od {low} zł
            </a>
            <a className="btn light press" href={phone.href}>
              <Phone />
              Zadzwoń
            </a>
          </div>
        </div>
        <div role="group" aria-label="Zdjęcia" className="hero-dots">
          {SLIDES.map((s, i) => (
            <button key={s.name} type="button" aria-label={'Zdjęcie ' + (i + 1)} aria-pressed={i === slide} onClick={() => go(i)}>
              <span />
            </button>
          ))}
          <button type="button" className="hero-pause" aria-label={paused ? 'Włącz pokaz zdjęć' : 'Zatrzymaj pokaz zdjęć'} onClick={() => setPaused(!paused)}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path d={paused ? 'M5 3L17 10L5 17Z' : 'M4 3H8V17H4Z M12 3H16V17H12Z'} fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
