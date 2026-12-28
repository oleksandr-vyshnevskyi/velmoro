import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { addDays, carsIn, closedDay, firstDay, freeHours, isDay, lastDay, listOf, picked, quote, resting, telegramLink, tidy, validPhone, warsaw, weekday, whatsappLink } from '../shared/logic'
import { dateLong, dateText, onDay } from '../shared/polish'
import type { Busy, Count, OrderInput, PriceId, Site } from '../shared/types'
import { source } from './track'

const EMPTY = { step: 1, home: false, count: {} as Count, address: '', district: '', day: '', hour: '', name: '', phone: '', model: '', comment: '', site: '' }
type Form = typeof EMPTY
type Status = 'edit' | 'sending' | 'sent' | 'failed' | 'limit'

const DRAFT = 'order-steps'
const NEAR = 6

export const useOrder = (site: Site) => {
  const [form, setForm] = useState<Form>(EMPTY)
  const [status, setStatus] = useState<Status>('edit')
  const [checked, setChecked] = useState(false)
  const [jump, setJump] = useState(0)
  const [fail, setFail] = useState(0)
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
      if (saved) {
        const old = { ...EMPTY, ...JSON.parse(saved) }
        setForm({ ...old, count: tidy(old.count) })
      }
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
    const next = { ...form, step, ...part }
    setForm(next)
    setTaken(false)
    if (status !== 'edit') setStatus('edit')
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(next))
    } catch {
      return
    }
  }

  const items = picked(form.count)
  const cars = carsIn(form.count)
  const empty = !items.length
  const q = quote(site.prices, form.count)
  const total = q.sum + ' zł'
  const away = resting(site.rest, now.day)
  const min = firstDay(site.rest, now.day)
  const max = lastDay(site.rest, now.day)
  const hours = useMemo(
    () => freeHours({ days: site.days, rest: site.rest, off: site.off, busy, day: form.day, minutes: q.minutes, now }),
    [site, busy, form.day, q.minutes, now],
  )
  const near = useMemo(() => {
    const list: string[] = []
    for (let day = min; day <= max && list.length < NEAR; day = addDays(day, 1)) {
      if (freeHours({ days: site.days, rest: site.rest, off: site.off, busy, day, minutes: q.minutes, now }).length) list.push(day)
    }
    return list
  }, [site, busy, min, max, q.minutes, now])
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

  const missing = [!form.district && 'dzielnica', !form.address.trim() && 'ulica i numer', !isDay(form.day) && 'dzień', isDay(form.day) && !hour && hours.length > 0 && 'godzina'].filter(Boolean) as string[]
  const reach = empty ? 1 : missing.length || dayError || !hour ? 2 : 3
  const step = Math.min(form.step, reach)
  const phoneBad = !validPhone(form.phone)
  const when = [isDay(form.day) && dateLong(form.day), hour].filter(Boolean).join(', ')
  const names = items.map((e) => e.pl + (e.n > 1 ? ' × ' + e.n : ''))
  const message = [
    cars || empty ? 'Dzień dobry, chcę zamówić sprzątanie auta.' : 'Dzień dobry, chcę zamówić czyszczenie.',
    names.join(', '),
    cars > 0 && form.model.trim() && 'Auto: ' + form.model.trim(),
    !empty && 'Razem: ' + total,
    form.district && 'Dzielnica: ' + form.district,
    'Adres: ' + (form.address.trim() || 'do ustalenia'),
    'Termin: ' + (when || 'do ustalenia'),
    form.name.trim() && 'Imię: ' + form.name.trim(),
    form.comment.trim() && 'Uwagi: ' + form.comment.trim(),
  ]
    .filter(Boolean)
    .join('\n')

  const go = (to: number) => {
    set({ step: to })
    setChecked(false)
    setJump((n) => n + 1)
  }

  const next = () => {
    if (reach > step) return go(step + 1)
    setChecked(true)
    setFail((n) => n + 1)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return
    setChecked(true)
    if (phoneBad) return document.getElementById('tel')?.focus()
    if (reach < 3) return
    setStatus('sending')
    const body: OrderInput = {
      ...listOf(form.count),
      address: form.address,
      district: form.district,
      day: form.day,
      hour,
      name: form.name,
      phone: form.phone,
      model: form.model,
      comment: form.comment,
      source: source(),
      site: form.site,
    }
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
        await refresh()
        go(2)
        setTaken(true)
        setStatus('edit')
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
    change: (id: PriceId, n: number) => set({ count: tidy({ ...form.count, [id]: n }) }),
    step,
    reach,
    fell: form.step > step,
    jump,
    fail,
    go,
    next,
    items,
    names,
    cars,
    empty,
    total,
    sum: q.sum,
    booked,
    minutes: q.minutes,
    away,
    min,
    max,
    near,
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
