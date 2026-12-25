import type { CarId, ExtraId } from './types'
import { carById, extraById } from './catalog'

const MONTH = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня']

export const dateUa = (day: string) => Number(day.slice(8)) + ' ' + MONTH[Number(day.slice(5, 7)) - 1]
export const carUa = (id: CarId) => carById(id)?.ua ?? id
export const extrasUa = (list: ExtraId[]) => list.map((id) => extraById(id)?.ua ?? id).join(', ')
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

export const REMIND = 'Dzień dobry, tu Elno z Velmoro Clean. Minęło trochę czasu od sprzątania auta. Umówić kolejny termin?'
