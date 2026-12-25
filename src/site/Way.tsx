import { useEffect, useRef, useState } from 'react'
import { CARS } from '../shared/catalog'

const RAIL = 'M-200 190C-100 190 -40 190 40 190C180 190 230 120 388 120C540 120 590 200 736 200C880 200 930 110 1084 110C1220 110 1280 160 1560 160'
const STEPS = [
  { name: 'Zamawiasz', text: 'Na stronie albo przez telefon.', x: 40, y: 103, at: 346 },
  { name: 'Potwierdzam termin', text: 'Dostajesz wiadomość z godziną i ceną.', x: 388, y: 33, at: 705 },
  { name: 'Przyjeżdżam', text: 'Pod dom albo do garażu. Potrzebuję tylko kluczyków i miejsca obok auta.', x: 736, y: 113, at: 1068 },
  { name: 'Auto jest czyste', text: 'Na koniec sprawdzamy je razem.', x: 1084, y: 23, at: 1431 },
]

export const Way = () => {
  const [step, setStep] = useState(3)
  const [go, setGo] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const watch = useRef<IntersectionObserver | null>(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !box.current) return
    setStep(0)
    const run = (i: number) => {
      setGo(true)
      setStep(i)
      if (i < 3) timer.current = window.setTimeout(() => run(i + 1), 1900)
    }
    watch.current = new IntersectionObserver(
      (list) => {
        if (!list.some((x) => x.isIntersecting)) return
        watch.current?.disconnect()
        timer.current = window.setTimeout(() => run(1), 700)
      },
      { threshold: 0.35 },
    )
    watch.current.observe(box.current)
    return () => {
      watch.current?.disconnect()
      clearTimeout(timer.current)
    }
  }, [])

  const pick = (i: number) => {
    clearTimeout(timer.current)
    watch.current?.disconnect()
    setGo(true)
    setStep(i)
  }

  return (
    <section className="way dark">
      <h2>Jak pracuję</h2>
      <div className="way-box" ref={box}>
        <svg className="road" viewBox="0 -40 1360 280" aria-hidden="true">
          <path d="M230 148V50H290V20H355V122Z M580 167V100H605V60H622V10H630L636 -36L642 10H650V60H667V100H692V197Z M925 151V70H975V30H1035V114Z M1285 138V80L1325 48L1365 80V150Z" fill="#00616a" />
          <path d="M250 66V116 M270 66V116 M310 36V100 M334 36V100 M943 86V126 M960 86V126 M993 46V94 M1017 46V94 M1325 84V94" fill="none" stroke="#007a83" strokeWidth="10" strokeDasharray="10 12" />
          <path d={RAIL} fill="none" stroke="#1e2225" strokeWidth="34" />
          <path d={RAIL} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="22 18" />
          <path d="M40 174V103 M388 104V33 M736 184V113 M1084 94V23" fill="none" stroke="#fff" strokeWidth="5" />
          {STEPS.map((s, i) => (
            <g key={s.name} className={i <= step ? 'post on' : 'post'}>
              <circle cx={s.x} cy={s.y} r="27" />
              <text x={s.x} y={s.y + 14} textAnchor="middle">
                {i + 1}
              </text>
            </g>
          ))}
          <g className={go ? 'ride go' : 'ride'} style={{ offsetDistance: STEPS[step].at + 'px' }}>
            <g transform="translate(-71 -92) scale(1.25)">
              <path d={CARS[0].d} fill="#fff" fillRule="evenodd" />
              {[24, 89].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="51" r="9" fill="#1e2225" stroke="#fff" strokeWidth="2" />
                  <circle cx={x} cy="51" r="3.8" fill="#fff" />
                </g>
              ))}
            </g>
          </g>
          <path className="shine" d="M1250 -6Q1253 11 1270 14Q1253 17 1250 34Q1247 17 1230 14Q1247 11 1250 -6Z M1284 -32Q1286 -22 1296 -20Q1286 -18 1284 -8Q1282 -18 1272 -20Q1282 -22 1284 -32Z" fill="#fff" style={{ opacity: step === 3 ? 1 : 0 }} />
        </svg>
        <div className="lane" aria-hidden="true">
          <svg className={go ? 'go' : undefined} viewBox="0 0 30 56" width="30" height="56" style={{ top: `calc(${step * 25}% + 60px)` }}>
            <path d="M7 1H23C27 1 28 4 28 8V48C28 53 26 55 22 55H8C4 55 2 53 2 48V8C2 4 3 1 7 1Z" fill="#fff" />
            <path d="M6 13Q15 9 24 13L22 18H8Z M8 34H22L25 42Q15 46 5 42Z" fill="#1e2225" />
          </svg>
        </div>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s.name}>
              <button type="button" className={i <= step ? 'on' : undefined} onClick={() => pick(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && pick(i)}>
                <span className="sign" aria-hidden="true">
                  {i + 1}
                </span>
                <strong>{s.name}</strong>
                {s.text}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
