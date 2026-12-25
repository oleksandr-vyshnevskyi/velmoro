import { useEffect, useRef, useState } from 'react'

export type Line = { id: string; name: string; value: string; long?: boolean }
type Shown = Line & { gone?: boolean }

const merge = (old: Shown[], now: Line[]) => {
  const list: Shown[] = [...now]
  old.forEach((line, i) => {
    if (now.some((x) => x.id === line.id)) return
    const at = i ? list.findIndex((x) => x.id === old[i - 1].id) + 1 : 0
    list.splice(at, 0, { ...line, gone: true })
  })
  return list
}

export const Lines = ({ lines }: { lines: Line[] }) => {
  const key = JSON.stringify(lines)
  const [state, setState] = useState<{ key: string; list: Shown[] }>({ key, list: lines })
  if (state.key !== key) setState({ key, list: merge(state.list, lines) })

  useEffect(() => {
    if (!state.list.some((x) => x.gone)) return
    const timer = setTimeout(() => setState((s) => ({ ...s, list: s.list.filter((x) => !x.gone) })), 240)
    return () => clearTimeout(timer)
  }, [state.list])

  return state.list.map((x) => (
    <div key={x.id} className={x.gone ? 'bill-row gone' : 'bill-row'} aria-hidden={x.gone}>
      <div>
        <div key={x.long ? x.id : x.name} className={x.long ? 'bill-line long' : 'bill-line'}>
          <span>{x.name}</span>
          <span>{x.value}</span>
        </div>
      </div>
    </div>
  ))
}

export const Sum = ({ sum, from }: { sum: number; from: boolean }) => {
  const [shown, setShown] = useState(sum)
  const last = useRef(sum)

  useEffect(() => {
    const start = last.current
    if (start === sum) return
    const show = (n: number) => {
      last.current = n
      setShown(n)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return show(sum)
    const begin = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - begin) / 450)
      show(Math.round(start + (sum - start) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [sum])

  return `${from ? 'od ' : ''}${shown} zł`
}
