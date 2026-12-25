import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { carById, extraById } from '../shared/catalog'
import { closedDay, firstDay, freeHours, isDay, lastDay, quote, resting, telegramLink, validPhone, warsaw, weekday, whatsappLink } from '../shared/logic'
import { dateLong, dateText, onDay } from '../shared/polish'
import type { Busy, CarId, ExtraId, OrderInput, Site } from '../shared/types'
import { source } from './track'

const EMPTY = { car: 's' as CarId, extras: [] as ExtraId[], address: '', district: '', day: '', hour: '', name: '', phone: '', site: '' }
type Form = typeof EMPTY
type Status = 'edit' | 'sending' | 'sent' | 'failed' | 'limit'

const DRAFT = 'order'

export const useOrder = (site: Site) => {
  const [form, setForm] = useState<Form>(EMPTY)
  const [status, setStatus] = useState<Status>('edit')
  const [checked, setChecked] = useState(false)
  const [taken, setTaken] = useState(false)
  const [booked, setBooked] = useState({ when: '', day: '', hour: '' })
  const [busy, setBusy] = useState<Busy[]>([])
  const [now, setNow] = useState({ day: site.today, minutes: 0 })

  const refresh = () =>
    fetch('/api/busy')
      .then((r) => (r.ok ? (r.json() as Promise<Busy[]>) : null))
      .then((list) => list && setBusy(list))
      .catch(() => {})

  useEffect(() => {
    source()
    setNow(warsaw())
    void refresh()
    try {
      const saved = sessionStorage.getItem(DRAFT)
      if (saved) setForm({ ...EMPTY, ...JSON.parse(saved) })
    } catch {
      sessionStorage.removeItem(DRAFT)
    }
    const tick = setInterval(() => setNow(warsaw()), 60_000)
    const back = () => {
      if (!document.hidden) {
        setNow(warsaw())
        void refresh()
      }
    }
    document.addEventListener('visibilitychange', back)
    return () => {
      clearInterval(tick)
      document.removeEventListener('visibilitychange', back)
    }
  }, [])

  const set = (part: Partial<Form>) => {
    const next = { ...form, ...part }
    setForm(next)
    setTaken(false)
    if (status !== 'edit') setStatus('edit')
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(next))
    } catch {
      return
    }
  }

  const car = carById(form.car)!
  const q = quote(site.prices, form.car, form.extras)
  const total = (q.from ? 'od ' : '') + q.sum + ' zł'
  const away = resting(site.rest, now.day)
  const min = firstDay(site.rest, now.day)
  const max = lastDay(site.rest, now.day)
  const hours = useMemo(
    () => freeHours({ days: site.days, rest: site.rest, off: site.off, busy, day: form.day, minutes: q.minutes, now }),
    [site, busy, form.day, q.minutes, now],
  )
  const hour = hours.includes(form.hour) ? form.hour : ''

  let dayError = ''
  if (isDay(form.day)) {
    if (form.day < now.day) dayError = 'Ten dzień już minął, wybierz późniejszy'
    else if (form.day < min) dayError = `Pracuję od ${dateText(min)}, wybierz późniejszy dzień`
    else if (form.day > max) dayError = `Zapisy przyjmuję do ${dateText(max)}, wybierz wcześniejszy dzień`
    else if (!site.days[weekday(form.day)].on) dayError = `${onDay(form.day)} nie pracuję, wybierz inny dzień`
    else if (closedDay(site.off, form.day)) dayError = `${dateText(form.day)} nie pracuję, wybierz inny dzień`
    else if (!hours.length) dayError = 'Tego dnia nie ma już wolnych godzin, wybierz inny dzień'
  }
  if (taken && !dayError) dayError = 'Ta godzina jest już zajęta, wybierz inną'

  const missing = [!form.address.trim() && 'ulica i numer', !isDay(form.day) && 'dzień', isDay(form.day) && !hour && hours.length > 0 && 'godzina'].filter(Boolean) as string[]
  const phoneBad = !validPhone(form.phone)
  const when = [isDay(form.day) && dateLong(form.day), hour].filter(Boolean).join(', ')
  const names = [car.pl, ...form.extras.map((id) => extraById(id)!.pl)]
  const message = [
    'Dzień dobry, chcę zamówić sprzątanie auta.',
    names.join(', '),
    'Razem: ' + total,
    form.district && 'Dzielnica: ' + form.district,
    'Adres: ' + (form.address.trim() || 'do ustalenia'),
    'Termin: ' + (when || 'do ustalenia'),
    form.name.trim() && 'Imię: ' + form.name.trim(),
  ]
    .filter(Boolean)
    .join('\n')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return
    setChecked(true)
    if (phoneBad) return document.getElementById('tel')?.focus()
    if (missing.length || dayError || !hour) return
    setStatus('sending')
    const body: OrderInput = { ...form, hour, source: source() }
    try {
      const res = await fetch('/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) })
      if (res.ok) {
        setBooked({ when, day: form.day, hour })
        setStatus('sent')
        setChecked(false)
        sessionStorage.removeItem(DRAFT)
        void refresh()
        return
      }
      if (res.status === 409) {
        setStatus('edit')
        await refresh()
        setTaken(true)
        return
      }
      setStatus(res.status === 429 ? 'limit' : 'failed')
    } catch {
      setStatus('failed')
    }
  }

  const again = () => {
    setForm({ ...EMPTY, name: form.name, phone: form.phone, address: form.address, district: form.district })
    setStatus('edit')
    void refresh()
    try {
      sessionStorage.removeItem(DRAFT)
    } catch {
      return
    }
  }

  return {
    form,
    set,
    toggle: (id: ExtraId) => set({ extras: form.extras.includes(id) ? form.extras.filter((x) => x !== id) : [...form.extras, id] }),
    car,
    total,
    sum: q.sum,
    from: q.from,
    booked,
    minutes: q.minutes,
    away,
    min,
    max,
    hours,
    hour,
    when: status === 'sent' ? booked.when : when,
    dayError,
    missing,
    checked,
    phoneBad,
    status,
    submit,
    again,
    whatsapp: whatsappLink(site.contacts.whatsapp, message),
    telegram: telegramLink(site.contacts, message),
  }
}

export type OrderState = ReturnType<typeof useOrder>
