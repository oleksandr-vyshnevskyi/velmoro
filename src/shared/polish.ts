import type { Day } from './types'
import { weekday } from './logic'

const OF = ['poniedziałku', 'wtorku', 'środy', 'czwartku', 'piątku', 'soboty', 'niedzieli']
const NAME = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela']
const FREE = ['wolny', 'wolny', 'wolna', 'wolny', 'wolny', 'wolna', 'wolna']
const ON = ['W poniedziałek', 'We wtorek', 'W środę', 'W czwartek', 'W piątek', 'W sobotę', 'W niedzielę']
const MONTH = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia']
const SHORT = ['pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.', 'niedz.']

const time = (t: string) => t.replace(/^0/, '')
const join = (list: string[]) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' i ' + list[list.length - 1])

export const dateText = (day: string) => Number(day.slice(8)) + ' ' + MONTH[Number(day.slice(5, 7)) - 1]
export const dateLong = (day: string) => SHORT[weekday(day)] + ', ' + dateText(day)
export const dayShort = (day: string) => SHORT[weekday(day)]
export const dateShort = (day: string) => day.slice(8) + '.' + day.slice(5, 7)
export const onDay = (day: string) => ON[weekday(day)]

export const hoursText = (days: Day[]) => {
  const parts: string[] = []
  for (let i = 0; i < 7; i++) {
    if (!days[i].on) continue
    let j = i
    while (j < 6 && days[j + 1].on && days[j + 1].a === days[i].a && days[j + 1].b === days[i].b) j++
    const span = j === i ? NAME[i] : j === i + 1 ? NAME[i] + ' i ' + NAME[j] : `od ${OF[i]} do ${OF[j]}`
    parts.push(`${span} ${time(days[i].a)}–${time(days[i].b)}`)
    i = j
  }
  return parts.join(', ')
}

export const freeText = (days: Day[]) => {
  const off = days.flatMap((d, i) => (d.on ? [] : [i]))
  if (!off.length || off.length === 7) return ''
  return off.length === 1 ? `${NAME[off[0]]} ${FREE[off[0]]}` : 'wolne: ' + join(off.map((i) => NAME[i]))
}

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const durationText = (min: number) => [min >= 60 && Math.floor(min / 60) + ' h', min % 60 && (min % 60) + ' min'].filter(Boolean).join(' ')
