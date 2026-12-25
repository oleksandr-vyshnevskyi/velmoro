import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import type { SiteWork } from '../shared/types'

const KEYS: Record<string, (x: number) => number> = {
  ArrowLeft: (x) => x - 5,
  ArrowDown: (x) => x - 5,
  ArrowRight: (x) => x + 5,
  ArrowUp: (x) => x + 5,
  Home: () => 0,
  End: () => 100,
}

export const Compare = ({ work, hint }: { work: SiteWork; hint: boolean }) => {
  const [x, setX] = useState(50)
  const [drag, setDrag] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const stop = useRef(() => {})

  useEffect(() => {
    const el = box.current
    if (!hint || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timers: number[] = []
    const watch = new IntersectionObserver(
      (list) => {
        if (!list.some((e) => e.isIntersecting)) return
        watch.disconnect()
        timers = [72, 28, 50].map((to, i) => window.setTimeout(() => setX(to), 400 + i * 650))
      },
      { threshold: 0.7 },
    )
    watch.observe(el)
    stop.current = () => {
      watch.disconnect()
      timers.forEach(clearTimeout)
    }
    return () => stop.current()
  }, [hint])

  const put = (to: number) => {
    stop.current()
    setX(Math.min(100, Math.max(0, to)))
  }

  const point = (clientX: number) => {
    const r = box.current!.getBoundingClientRect()
    put(((clientX - r.left) / r.width) * 100)
  }

  const down = (e: PointerEvent) => {
    if (e.button || !e.isPrimary) return
    const knob = (e.target as Element).closest('[role=slider]')
    if (e.pointerType === 'touch' && !knob) return
    box.current!.setPointerCapture(e.pointerId)
    setDrag(true)
    if (!knob) point(e.clientX)
  }

  const key = (e: KeyboardEvent) => {
    const next = KEYS[e.key]
    if (!next) return
    e.preventDefault()
    put(next(x))
  }

  return (
    <figure>
      <div
        ref={box}
        className={drag ? 'compare drag' : 'compare'}
        style={{ '--x': x + '%' } as CSSProperties}
        onPointerDown={down}
        onPointerMove={(e) => drag && point(e.clientX)}
        onLostPointerCapture={() => setDrag(false)}
        onClick={(e) => point(e.clientX)}
      >
        <img src={work.after} alt={work.name + ' po sprzątaniu'} loading="lazy" draggable={false} />
        <span>Po</span>
        <div className="compare-before">
          <img src={work.before} alt={work.name + ' przed sprzątaniem'} loading="lazy" draggable={false} />
          <span>Przed</span>
        </div>
        <div className="compare-line" role="slider" tabIndex={0} aria-label={`${work.name}: granica między zdjęciem przed i po`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(x)} aria-valuetext={`Zdjęcie przed: ${Math.round(x)}%`} onKeyDown={key}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M18 16L10 24L18 32 M30 16L38 24L30 32" fill="none" stroke="currentColor" strokeWidth="3.5" />
          </svg>
        </div>
      </div>
      <figcaption>{work.name}</figcaption>
    </figure>
  )
}
