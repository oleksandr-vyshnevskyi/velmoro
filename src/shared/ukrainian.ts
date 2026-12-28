import type { CarId, Order } from './types'
import { carById } from './catalog'
import { countOf, picked } from './logic'

const MONTH = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня']

export const dateUa = (day: string) => Number(day.slice(8)) + ' ' + MONTH[Number(day.slice(5, 7)) - 1]
export const carUa = (id: CarId | '') => carById(id)?.ua ?? id
const itemsUa = (o: Pick<Order, 'car' | 'extras'>, cars: boolean) =>
  picked(countOf([o.car, ...o.extras]))
    .filter((e) => !!carById(e.id) === cars)
    .map((e) => e.ua + (e.n > 1 ? ' × ' + e.n : ''))
    .join(', ')
export const carsUa = (o: Pick<Order, 'car' | 'extras'>) => itemsUa(o, true)
export const extrasUa = (o: Pick<Order, 'car' | 'extras'>) => itemsUa(o, false)
export const orderUa = (o: Pick<Order, 'car' | 'model' | 'extras'>) => {
  const extras = extrasUa(o).toLowerCase()
  return o.car ? [carsUa(o) + (o.model ? ` (${o.model})` : ''), extras].filter(Boolean).join(', ') : 'Без авто: ' + extras
}
export const durationUa = (min: number) => (min >= 60 ? Math.floor(min / 60) + ' год' : '') + (min % 60 ? (min >= 60 ? ' ' : '') + (min % 60) + ' хв' : '')

export const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 10
  const b = n % 100
  return n + ' ' + (a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many)
}

export const HOLIDAY: Record<string, string> = {
  newyear: 'Новий рік',
  kings: 'Трьох королів',
  labour: 'Свято праці',
  constitution: 'День Конституції 3 травня',
  assumption: 'Успіння',
  saints: 'Усіх святих',
  independence: 'День незалежності Польщі',
  eve: 'Святвечір',
  christmas: 'Різдво',
  easter: 'Великдень',
  pentecost: 'Зелені свята',
  corpus: 'Боже Тіло',
}

export const REMIND = 'Dzień dobry, tu Elno z Velmoro Clean. Minęło trochę czasu od ostatniego sprzątania. Umówić kolejny termin?'
