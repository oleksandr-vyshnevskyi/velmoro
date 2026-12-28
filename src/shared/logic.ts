import { carById, CARS, EXTRAS, ITEMS } from './catalog'
import type { Busy, CarId, Contacts, Count, Day, Off, PriceId, Prices, Rest } from './types'

export const GAP = 30
export const LEAD = 60
export const AHEAD = 60
export const MAX = 5

export const two = (n: number) => String(n).padStart(2, '0')
export const toMin = (hour: string) => Number(hour.slice(0, 2)) * 60 + Number(hour.slice(3, 5))
export const toHour = (min: number) => two(Math.floor(min / 60)) + ':' + two(min % 60)
export const isDay = (day: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const d = new Date(day + 'T12:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day
}
export const weekday = (day: string) => (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7

export const addDays = (day: string, n: number) => {
  const d = new Date(day + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export const warsaw = (now = Date.now()) => {
  const [day, time] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw', dateStyle: 'short', timeStyle: 'short' }).format(now).split(' ')
  return { day, minutes: toMin(time) }
}

export const digits = (phone: string) => {
  let d = phone.replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  return d.length === 9 ? '48' + d : d
}

export const validPhone = (phone: string) => {
  const d = digits(phone)
  return d.length >= 10 && d.length <= 15
}

export const showPhone = (phone: string) => {
  const d = digits(phone)
  return d.length === 11 && d.startsWith('48') ? `+48 ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}` : '+' + d
}

export const carsIn = (count: Count) => CARS.reduce((n, c) => n + (count[c.id] ?? 0), 0)

export const tidy = (count: Count): Count => {
  const clean: Count = {}
  for (const { id } of CARS) clean[id] = Math.min(MAX, Math.max(0, Math.floor(Number(count[id]) || 0)))
  const cars = carsIn(clean)
  for (const e of EXTRAS) clean[e.id] = Math.min(e.inCar ? cars : MAX, Math.max(0, Math.floor(Number(count[e.id]) || 0)))
  return clean
}

export const countOf = (list: unknown[]): Count => {
  const count: Count = {}
  for (const { id } of ITEMS) count[id] = list.filter((x) => x === id).length
  return tidy(count)
}

export const picked = (count: Count) => ITEMS.flatMap((e) => (count[e.id] ? [{ ...e, n: count[e.id]! }] : []))

export const listOf = (count: Count): { car: CarId | ''; extras: PriceId[] } => {
  const all = picked(count).flatMap((e) => Array<PriceId>(e.n).fill(e.id))
  return carsIn(count) ? { car: all[0] as CarId, extras: all.slice(1) } : { car: '', extras: all }
}

export const readItems = (b: { car?: unknown; extras?: unknown }) => {
  if (b.car !== '' && !carById(String(b.car))) return null
  const count = countOf([b.car, ...(Array.isArray(b.extras) ? b.extras.slice(0, 100) : [])])
  return picked(count).length ? count : null
}

export const quote = (prices: Prices, count: Count) => ({
  sum: picked(count).reduce((n, e) => n + prices[e.id].price * e.n, 0),
  minutes: picked(count).reduce((n, e) => n + prices[e.id].min * e.n, 0),
})

const FIXED: Record<string, string> = {
  '01-01': 'newyear',
  '01-06': 'kings',
  '05-01': 'labour',
  '05-03': 'constitution',
  '08-15': 'assumption',
  '11-01': 'saints',
  '11-11': 'independence',
  '12-24': 'eve',
  '12-25': 'christmas',
  '12-26': 'christmas',
}

const easter = (year: number) => {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114
  return `${year}-${two(Math.floor(n / 31))}-${two((n % 31) + 1)}`
}

export const holiday = (day: string) => {
  if (FIXED[day.slice(5)]) return FIXED[day.slice(5)]
  const first = easter(Number(day.slice(0, 4)))
  if (day === first || day === addDays(first, 1)) return 'easter'
  if (day === addDays(first, 49)) return 'pentecost'
  if (day === addDays(first, 60)) return 'corpus'
  return ''
}

export const closedDay = (off: Off, day: string) => off.closed.includes(day) || (!!holiday(day) && !off.open.includes(day))

export const resting = (rest: Rest, today: string) => rest.on && rest.back > today

export const firstDay = (rest: Rest, today: string) => (resting(rest, today) ? rest.back : today)

export const lastDay = (rest: Rest, today: string) => addDays(firstDay(rest, today), AHEAD)

export const freeHours = (o: { days: Day[]; rest: Rest; off: Off; busy: Busy[]; day: string; minutes: number; now: { day: string; minutes: number } }) => {
  if (!isDay(o.day) || o.day < firstDay(o.rest, o.now.day) || o.day > lastDay(o.rest, o.now.day)) return []
  const plan = o.days[weekday(o.day)]
  if (!plan.on || closedDay(o.off, o.day)) return []
  const [open, end] = [toMin(plan.a), toMin(plan.b)]
  const need = Math.max(60, Math.min(o.minutes, end - Math.ceil(open / 60) * 60))
  const taken = o.busy.filter((b) => b.day === o.day)
  const list: string[] = []
  for (let t = Math.ceil(open / 60) * 60; t + need <= end; t += 60) {
    if (o.day === o.now.day && t < o.now.minutes + LEAD) continue
    if (taken.some((b) => t < b.to + GAP && b.from < t + o.minutes + GAP)) continue
    list.push(toHour(t))
  }
  return list
}

export const telegramLink = (c: Contacts, text?: string) => {
  const name = c.telegram.replace(/^(https?:\/\/)?(t\.me\/)?@?/, '').trim()
  return 'https://t.me/' + (name || '+' + digits(c.phone)) + (text ? '?text=' + encodeURIComponent(text) : '')
}

export const whatsappLink = (phone: string, text?: string) => 'https://wa.me/' + digits(phone) + (text ? '?text=' + encodeURIComponent(text) : '')
