import { type MouseEvent, useEffect, useRef, useState } from 'react'
import { CARS, EXTRAS, carById, extraById } from '../shared/catalog'
import { capital, durationText, hoursText } from '../shared/polish'
import type { Site } from '../shared/types'
import { CarIcon } from './CarIcon'
import { Phone, Telegram, Whatsapp } from './icons'
import { type Line, Lines, Sum } from './Receipt'
import type { OrderState } from './useOrder'

const openPicker = (e: MouseEvent<HTMLInputElement>) => {
  try {
    e.currentTarget.showPicker()
  } catch {
    return
  }
}

type Props = { site: Site; order: OrderState; phone: { href: string; text: string }; onPolicy: () => void }

export const OrderSection = ({ site, order, phone, onPolicy }: Props) => {
  const { form, set, checked } = order
  const bad = (wrong: boolean) => (checked && wrong ? true : undefined)
  const sending = order.status === 'sending'
  const sent = order.status === 'sent'
  const [fallen, setFallen] = useState(false)
  const bill = useRef<HTMLDivElement>(null)
  const done = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!sent) return setFallen(false)
    done.current?.focus({ preventScroll: true })
    const r = bill.current!.getBoundingClientRect()
    if (r.top < 0 || r.bottom > innerHeight) {
      bill.current!.scrollIntoView({ block: r.height > innerHeight - 24 ? 'end' : 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
    const timer = setTimeout(() => setFallen(true), 900)
    return () => clearTimeout(timer)
  }, [sent])

  const lines: Line[] = [
    { id: 'car', name: carById(form.car)!.pl, value: site.prices[form.car].price + ' zł' },
    ...form.extras.map((id) => {
      const e = extraById(id)!
      return { id, name: e.pl, value: `${e.from ? 'od ' : ''}${site.prices[id].price} zł` }
    }),
  ]
  if (form.address.trim()) lines.push({ id: 'address', name: 'Adres', value: form.address.trim(), long: true })
  if (order.when) lines.push({ id: 'when', name: 'Termin', value: order.when, long: true })

  return (
    <section id="cena" className="order">
      <h2>Policz i zamów</h2>
      <div className="order-grid">
        <div className="order-form">
          <fieldset>
            <legend>Jakie masz auto?</legend>
            <div className="cars">
              {CARS.map((c) => (
                <button key={c.id} type="button" aria-pressed={c.id === form.car} onClick={() => set({ car: c.id })}>
                  <CarIcon car={c} bg={c.id === form.car ? '#1e2225' : '#e4e6e6'} />
                  <strong>{c.pl}</strong>
                  <span>{site.prices[c.id].price} zł</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Co jeszcze doliczyć?</legend>
            <div className="extras">
              {EXTRAS.map((e) => (
                <label key={e.id}>
                  <input type="checkbox" checked={form.extras.includes(e.id)} onChange={() => order.toggle(e.id)} />
                  <span>{e.pl}</span>
                  <strong>
                    {e.from ? 'od ' : '+'}
                    {site.prices[e.id].price} zł
                  </strong>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset id="termin">
            <legend>Dokąd i kiedy przyjechać?</legend>
            <div className="visit">
              <div>
                <label htmlFor="ulica">Ulica i numer</label>
                <input id="ulica" type="text" autoComplete="street-address" maxLength={120} value={form.address} aria-invalid={bad(!form.address.trim())} onChange={(e) => set({ address: e.target.value })} />
              </div>
              <div className="visit-time">
                <div>
                  <label htmlFor="dzien">Dzień</label>
                  <input id="dzien" type="date" min={order.min} max={order.max} value={form.day} aria-invalid={bad(!form.day || !!order.dayError)} onChange={(e) => set({ day: e.target.value })} onClick={openPicker} />
                </div>
                <div>
                  <label htmlFor="godzina">Godzina</label>
                  <select id="godzina" value={order.hour} disabled={!!form.day && !order.hours.length} aria-invalid={bad(!order.hour)} onChange={(e) => set({ hour: e.target.value })}>
                    <option value="">{form.day ? 'Wybierz' : 'Najpierw dzień'}</option>
                    {order.hours.map((h) => (
                      <option key={h}>{h}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            {order.dayError && (
              <p role="alert" className="error">
                {order.dayError}
              </p>
            )}
            <p>{capital(hoursText(site.days))}. Widzisz tylko wolne godziny.</p>
          </fieldset>
        </div>

        <aside aria-label="Twój rachunek">
          <div className={sent ? 'bill torn' : 'bill'} ref={bill}>
            <h3>Twój rachunek</h3>
            <Lines lines={lines} />
            <div className="bill-time">
              <span>Czas pracy</span>
              <span>około {durationText(order.minutes)}</span>
            </div>
            <div className="bill-total">
              <span>Razem</span>
              <strong aria-hidden="true">
                <Sum sum={order.sum} from={order.from} />
              </strong>
              <span className="unseen" aria-live="polite">
                {order.total}
              </span>
            </div>
            {sent && (
              <div role="status" className="sent" tabIndex={-1} ref={done}>
                <div className="stamp" aria-hidden="true">
                  <span>Zamówione na</span>
                  <strong>{order.booked.day.slice(8) + '.' + order.booked.day.slice(5, 7)}</strong>
                  <strong>{order.booked.hour}</strong>
                </div>
                <strong>Zamówienie wysłane</strong>
                <p>
                  {order.when}, {form.address.trim()}. Potwierdzę termin wiadomością na {form.phone}.
                </p>
                <p>
                  Coś się zmieniło? <a href={phone.href}>Zadzwoń</a>
                </p>
                <button type="button" onClick={order.again}>
                  Zamów jeszcze jedno
                </button>
              </div>
            )}
          </div>
          {!(sent && fallen) && (
            <div className={sent ? 'stub fall' : 'stub'} inert={sent}>
              <form onSubmit={order.submit} noValidate>
                <label htmlFor="imie">
                  Imię <span>(opcjonalnie)</span>
                </label>
                <input id="imie" type="text" autoComplete="given-name" maxLength={40} value={form.name} onChange={(e) => set({ name: e.target.value })} />
                <label htmlFor="tel">Twój telefon</label>
                <input id="tel" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={form.phone} aria-invalid={bad(order.phoneBad)} aria-describedby="telerr" onChange={(e) => set({ phone: e.target.value })} />
                <div className="trap" aria-hidden="true">
                  <label htmlFor="strona">Strona</label>
                  <input id="strona" type="text" tabIndex={-1} autoComplete="off" value={form.site} onChange={(e) => set({ site: e.target.value })} />
                </div>
                {checked && order.phoneBad && (
                  <p id="telerr" role="alert" className="error">
                    Wpisz numer, co najmniej 9 cyfr
                  </p>
                )}
                {checked && (order.missing.length > 0 || order.dayError) && (
                  <p role="alert" className="error">
                    <a href="#termin">{order.dayError || 'Uzupełnij: ' + order.missing.join(', ')}</a>
                  </p>
                )}
                {(order.status === 'failed' || order.status === 'limit') && (
                  <p role="alert" className="error">
                    {order.status === 'limit' ? 'Nie mogę teraz przyjąć kolejnego zamówienia.' : 'Nie udało się wysłać.'} Twoje dane zostały. Wyślij zamówienie przez WhatsApp albo zadzwoń.
                  </p>
                )}
                <button className="btn press" type="submit" aria-disabled={sending}>
                  {sending ? 'Wysyłam' : 'Zamów sprzątanie'}
                </button>
                <p className="small">
                  Potwierdzę termin wiadomością.{' '}
                  <a href="#prywatnosc" onClick={onPolicy}>
                    Polityka prywatności
                  </a>
                </p>
              </form>
              <div className="bill-links">
                <a className="wa" href={order.whatsapp} target="_blank" rel="noopener">
                  <Whatsapp />
                  WhatsApp
                </a>
                <a className="tg" href={order.telegram} target="_blank" rel="noopener">
                  <Telegram />
                  Telegram
                </a>
                <a className="call" href={phone.href}>
                  <Phone />
                  Zadzwoń
                </a>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}
