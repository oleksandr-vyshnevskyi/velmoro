import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Arrow } from './icons'

type Props = { title: string; label: string; prev: string; next: string; children: ReactNode }

export const Slider = ({ title, label, prev, next, children }: Props) => {
  const box = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })

  useEffect(() => {
    const el = box.current!
    const check = () => {
      const start = el.scrollLeft < 8
      const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8
      setEdge((e) => (e.start === start && e.end === end ? e : { start, end }))
    }
    const size = new ResizeObserver(check)
    size.observe(el)
    el.addEventListener('scroll', check, { passive: true })
    return () => {
      size.disconnect()
      el.removeEventListener('scroll', check)
    }
  }, [])

  const move = (d: number) => {
    const el = box.current
    const card = el?.firstElementChild as HTMLElement | null
    if (el && card) el.scrollBy({ left: d * (card.offsetWidth + 20), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  return (
    <>
      <div className="slider-head">
        <h2>{title}</h2>
        <div hidden={edge.start && edge.end}>
          <button type="button" aria-label={prev} aria-disabled={edge.start} onClick={() => move(-1)}>
            <Arrow back />
          </button>
          <button type="button" aria-label={next} aria-disabled={edge.end} onClick={() => move(1)}>
            <Arrow />
          </button>
        </div>
      </div>
      <div className="slider" ref={box} role="group" tabIndex={0} aria-label={label}>
        {children}
      </div>
    </>
  )
}
