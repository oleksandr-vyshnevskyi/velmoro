import { useEffect, useRef, useState } from 'react'
import { ITEMS } from '../shared/catalog'
import { carsIn, closedDay, digits, GAP, listOf, MAX, picked, quote, showPhone, tidy, toMin, two, validPhone, whatsappLink } from '../shared/logic'
import type { Count, Order } from '../shared/types'
import { carsUa, dateUa, durationUa, extrasUa, orderUa, plural } from '../shared/ukrainian'
import { call } from './api'
import type { Ctx } from './Panel'

const TABS = ['Нові', 'Записані', 'Готові']
export const HOURS = Array.from({ length: 17 }, (_, i) => two(i + 6) + ':00')

const ago = (at: number) => {
  const min = Math.max(0, Math.round((Date.now() - at) / 60_000))
  if (min < 1) return 'щойно'
  if (min < 60) return plural(min, 'хвилину', 'хвилини', 'хвилин') + ' тому'
  if (min < 1440) return plural(Math.round(min / 60), 'годину', 'години', 'годин') + ' тому'
  return plural(Math.round(min / 1440), 'день', 'дні', 'днів') + ' тому'
}

const where = (o: Order) => [o.address, o.district].filter(Boolean).join(', ') || 'Адреси немає'
const tel = (phone: string) => 'tel:+' + digits(phone)

let lastTab = 0

type Slot = { id: number; day: string; hour: string; minutes: number }

const Clash = ({ data, slot }: { data: Ctx['data']; slot: Slot }) => {
  const from = toMin(slot.hour)
  const near = data.orders.filter((o) => o.id !== slot.id && o.status < 2 && o.day === slot.day && from < toMin(o.hour) + o.minutes + GAP && toMin(o.hour) < from + slot.minutes + GAP)
  const shut = !!slot.day && closedDay(data.settings.off, slot.day)
  if (!near.length && !shut) return null
  return (
    <div role="alert" className="bad gap">
      {shut && <p>Цього дня в тебе вихідний.</p>}
      {near.map((o) => (
        <p key={o.id}>
          Не встигнеш: о {o.hour} уже є {[o.name || showPhone(o.phone), o.address].filter(Boolean).join(', ')}, робота {durationUa(o.minutes)}.
        </p>
      ))}
    </div>
  )
}

export const Orders = ({ data, go }: Ctx) => {
  const [tab, setTab] = useState(lastTab)
  const pick = (i: number) => {
    lastTab = i
    setTab(i)
  }
  return (
    <>
      <div role="group" aria-label="Статус заявок" className="segs">
        {TABS.map((name, i) => (
          <button key={name} type="button" aria-pressed={tab === i} onClick={() => pick(i)}>
            {name} {data.orders.filter((o) => o.status === i).length}
          </button>
        ))}
      </div>
      <div className="board">
        {TABS.map((name, status) => {
          const list = data.orders.filter((o) => o.status === status)
          return (
            <section key={name} className={tab === status ? 'stack' : 'stack rest'} aria-label={name}>
              <h2>
                {name} {list.length}
              </h2>
              {list.map((o) => (
                <article key={o.id} className="card">
                  <button type="button" className="open" onClick={() => go('order', o.id)}>
                    <span className="row">
                      <strong>{carsUa(o) || 'Без авто'}</strong>
                      <span className="big">{o.sum} zł</span>
                    </span>
                    <span>{extrasUa(o) || 'Без доплат'}</span>
                    <span className="when">
                      {where(o)}, {dateUa(o.day)}, {o.hour}
                    </span>
                    <span className="dim">
                      {o.name || 'Без імені'}
                      <span className="side">, {showPhone(o.phone)}</span>
                      {status === 0 && ', ' + ago(o.created)}
                    </span>
                  </button>
                  <div className="two">
                    <a className="b main" href={tel(o.phone)}>
                      Подзвонити
                    </a>
                    <button className="b" type="button" onClick={() => go('order', o.id)}>
                      Відкрити
                    </button>
                  </div>
                </article>
              ))}
              {!list.length && <p className="empty">{status === 0 ? 'Тут поки порожньо. Нова заявка з’явиться тут і прийде в Telegram.' : 'Тут поки порожньо.'}</p>}
              {status < 2 && (
                <button className="b white add" type="button" onClick={() => go('new')}>
                  Додати заявку з дзвінка
                </button>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}

type Draft = Pick<Order, 'name' | 'day' | 'hour' | 'note' | 'address'> & { sum: string }

export const OrderCard = ({ order, data, go, act, say }: Ctx & { order: Order }) => {
  const [draft, setDraft] = useState<Draft>({ name: order.name, day: order.day, hour: order.hour, note: order.note, address: order.address, sum: String(order.sum) })
  const waiting = useRef<Partial<Draft>>({})
  const timer = useRef(0)
  const path = '/panel/orders/' + order.id

  const flush = async () => {
    clearTimeout(timer.current)
    const part = waiting.current
    if (!Object.keys(part).length) return
    waiting.current = {}
    await call('PATCH', path, { ...part, ...(part.sum === undefined ? {} : { sum: Number(part.sum) || 0 }) })
  }

  const set = (part: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...part }))
    waiting.current = { ...waiting.current, ...part }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void act(flush), 700)
  }

  useEffect(
    () => () => {
      void flush().catch(() => say('Не збережено. Відкрий заявку і перевір.'))
    },
    [],
  )

  const move = async (status: number, text: string) => {
    const old = order.status
    const ok = await act(
      async () => {
        await flush()
        await call('PATCH', path, { status })
      },
      text,
      () => call('PATCH', path, { status: old }),
    )
    if (!ok) return
    if (status === 1) lastTab = 1
    if (status !== 2) go('orders')
  }

  const sum = Number(draft.sum) || 0
  const yes = `Dzień dobry, tu Elno z Velmoro Clean. Potwierdzam ${order.car ? 'sprzątanie auta' : 'czyszczenie'}: ${draft.day.split('-').reverse().join('.')}, godz. ${draft.hour}${draft.address ? ', ' + draft.address : ''}. Cena: ${sum} zł.`
  const google = data.settings.contacts.google
  const ask = 'Dziękuję za zamówienie! Będę wdzięczny za krótką opinię' + (google ? ' w Google: ' + google : '.')
  const hours = HOURS.includes(draft.hour) ? HOURS : [draft.hour, ...HOURS]

  return (
    <>
      <section className="card">
        <div className="row">
          <strong>{draft.name.trim() || 'Без імені'}</strong>
          <span className="big">{sum} zł</span>
        </div>
        <p>
          {orderUa(order)}
        </p>
        {order.comment && <p>Коментар: {order.comment}</p>}
        <p className="when">
          {where({ ...order, address: draft.address })}, {draft.day ? dateUa(draft.day) : ''}, {draft.hour}
        </p>
        <p className="dim">
          {showPhone(order.phone)}. Прийшов з: {order.source || 'Сайт'}. Робота {durationUa(order.minutes)}
        </p>
        <div className="two">
          <a className="b main" href={tel(order.phone)}>
            Подзвонити
          </a>
          <a className="b" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(draft.address + ', Warszawa')} target="_blank" rel="noopener">
            Маршрут
          </a>
          <a className="b" href={whatsappLink(order.phone)} target="_blank" rel="noopener">
            WhatsApp
          </a>
          <a className="b" href={'https://t.me/+' + digits(order.phone)} target="_blank" rel="noopener">
            Telegram
          </a>
        </div>
      </section>
      <section className="card">
        <div className="day-hour">
          <div>
            <label className="lb" htmlFor="od">
              День
            </label>
            <input className="in" id="od" type="date" value={draft.day} onChange={(e) => e.target.value && set({ day: e.target.value })} />
          </div>
          <div>
            <label className="lb" htmlFor="ot">
              Година
            </label>
            <select className="in" id="ot" value={draft.hour} onChange={(e) => set({ hour: e.target.value })}>
              {hours.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
          </div>
        </div>
        {order.status < 2 && <Clash data={data} slot={{ id: order.id, day: draft.day, hour: draft.hour, minutes: order.minutes }} />}
        <label className="lb" htmlFor="oa">
          Адреса
        </label>
        <input className="in" id="oa" value={draft.address} onChange={(e) => set({ address: e.target.value })} />
        <label className="lb" htmlFor="oi">
          Ім’я клієнта
        </label>
        <input className="in" id="oi" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
        <label className="lb" htmlFor="op">
          Кінцева ціна, zł
        </label>
        <input className="in" id="op" type="number" inputMode="numeric" min="0" value={draft.sum} onChange={(e) => set({ sum: e.target.value })} />
        <label className="lb" htmlFor="on">
          Нотатка для себе
        </label>
        <textarea className="in" id="on" value={draft.note} onChange={(e) => set({ note: e.target.value })} />
        <div className="stack tight">
          {order.status === 0 && (
            <>
              <a className="b ink" href={whatsappLink(order.phone, yes)} target="_blank" rel="noopener" onClick={() => void move(1, 'Записано')}>
                Записати і написати у WhatsApp
              </a>
              <a className="b phone" href={`sms:+${digits(order.phone)}?&body=${encodeURIComponent(yes)}`} onClick={() => void move(1, 'Записано')}>
                Записати і надіслати SMS
              </a>
              <button className="b" type="button" onClick={() => void move(1, 'Записано')}>
                Просто записати
              </button>
            </>
          )}
          {order.status === 1 && (
            <button className="b ink" type="button" onClick={() => void move(2, 'Готово, клієнт у базі')}>
              Готово, усе чисто
            </button>
          )}
          {order.status === 2 && (
            <a className="b ink" href={whatsappLink(order.phone, ask)} target="_blank" rel="noopener">
              Попросити відгук у WhatsApp
            </a>
          )}
          {order.status < 2 && (
            <button className="b danger" type="button" onClick={() => void move(3, 'Заявку скасовано')}>
              Скасувати заявку
            </button>
          )}
        </div>
      </section>
    </>
  )
}

export const NewOrder = ({ data, act, go }: Ctx) => {
  const [form, setForm] = useState({ phone: '', name: '', count: {} as Count, address: '', day: data.now.day, hour: '10:00', source: 'Дзвінок' })
  const [busy, setBusy] = useState(false)
  const set = (part: Partial<typeof form>) => setForm({ ...form, ...part })
  const q = quote(data.settings.prices, form.count)
  const known = data.clients.find((c) => c.phone === digits(form.phone))
  const ready = validPhone(form.phone) && !!form.day && picked(form.count).length > 0

  const save = async () => {
    if (!ready || busy) return
    setBusy(true)
    const ok = await act(() => call('POST', '/panel/orders', { ...form, ...listOf(form.count), name: form.name || known?.name || '' }), 'Записано')
    setBusy(false)
    if (ok) {
      lastTab = 1
      go('orders')
    }
  }

  return (
    <section className="card">
      <label className="lb first" htmlFor="np">
        Телефон клієнта
      </label>
      <input className="in" id="np" type="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
      {known && <p className="dim">Уже є в базі: {known.name || 'без імені'}</p>}
      <label className="lb" htmlFor="nn">
        Ім’я
      </label>
      <input className="in" id="nn" value={form.name} placeholder={known?.name} onChange={(e) => set({ name: e.target.value })} />
      <p className="lb">Що чистимо</p>
      <div className="picks">
        {ITEMS.map((e) => {
          const n = form.count[e.id] ?? 0
          const inCar = 'inCar' in e && !!e.inCar
          const change = (to: number) => set({ count: tidy({ ...form.count, [e.id]: to }) })
          return (
            <div key={e.id} role="group" aria-label={e.ua} className={n ? 'on' : undefined}>
              <span>
                {e.ua}, {data.settings.prices[e.id].price} zł
              </span>
              {n > 0 && (
                <>
                  <button type="button" aria-label="Менше" onClick={() => change(n - 1)}>
                    −
                  </button>
                  <strong aria-live="polite">{n}</strong>
                </>
              )}
              <button type="button" aria-label="Додати" disabled={n >= (inCar ? carsIn(form.count) : MAX)} onClick={() => change(n + 1)}>
                +
              </button>
            </div>
          )
        })}
      </div>
      <label className="lb" htmlFor="na">
        Адреса
      </label>
      <input className="in" id="na" value={form.address} onChange={(e) => set({ address: e.target.value })} />
      <div className="day-hour gap">
        <div>
          <label className="lb first" htmlFor="nd">
            День
          </label>
          <input className="in" id="nd" type="date" value={form.day} onChange={(e) => set({ day: e.target.value })} />
        </div>
        <div>
          <label className="lb first" htmlFor="nh">
            Година
          </label>
          <select className="in" id="nh" value={form.hour} onChange={(e) => set({ hour: e.target.value })}>
            {HOURS.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </div>
      </div>
      <Clash data={data} slot={{ id: 0, day: form.day, hour: form.hour, minutes: q.minutes }} />
      <label className="lb" htmlFor="ns">
        Звідки клієнт
      </label>
      <select className="in" id="ns" value={form.source} onChange={(e) => set({ source: e.target.value })}>
        {['Дзвінок', 'Рекомендація', 'Google', 'Telegram', 'Facebook', 'OLX', 'Fixly', 'Візитка', 'Партнер'].map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <div className="row total">
        <strong>Разом, {durationUa(q.minutes)}</strong>
        <span className="big">{q.sum} zł</span>
      </div>
      <button className="b main wide" type="button" disabled={!ready} onClick={() => void save()}>
        {busy ? 'Записую' : 'Записати'}
      </button>
    </section>
  )
}
