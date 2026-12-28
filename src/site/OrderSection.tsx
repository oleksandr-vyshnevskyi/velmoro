import { type MouseEvent, useEffect, useRef, useState } from 'react'
import { CARS, type Car, DISTRICTS, districtYes, type Extra, EXTRAS } from '../shared/catalog'
import { MAX } from '../shared/logic'
import { capital, dateShort, dayShort, durationText, hoursText } from '../shared/polish'
import type { Site } from '../shared/types'
import { CarIcon } from './CarIcon'
import { Phone, Telegram, Whatsapp } from './icons'
import { type Line, Lines, Sum } from './Receipt'
import type { OrderState } from './useOrder'

const STEPS = ['Co czyścimy', 'Gdzie i kiedy', 'Kontakt']
const NOTES = ['Wybierz i zobacz cenę', 'Adres i wolna godzina', 'Telefon i gotowe']

const openPicker = (e: MouseEvent<HTMLInputElement>) => {
  try {
    e.currentTarget.showPicker()
  } catch {
    return
  }
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const Must = () => (
  <span className="must" aria-hidden="true">
    *
  </span>
)

const Rows = ({ list, site, order }: { list: (Car | Extra)[]; site: Site; order: OrderState }) => (
  <div className="rows">
    {list.map((e) => {
      const n = order.form.count[e.id] ?? 0
      const extra = 'inCar' in e && !!e.inCar
      const size = 'size' in e && e.size ? ', ' + e.size : ''
      return (
        <div key={e.id} role="group" aria-label={e.pl} className={n ? 'row on' : 'row'}>
          <button type="button" className="row-main" aria-pressed={n > 0} onClick={() => n < 2 && order.change(e.id, n ? 0 : 1)}>
            {'x1' in e && <CarIcon car={e} bg={n ? '#1e2225' : '#e4e6e6'} />}
            {!('x1' in e) && e.d && (
              <svg viewBox="0 0 160 62" aria-hidden="true">
                <path d={e.d} fill="currentColor" fillRule="evenodd" />
              </svg>
            )}
            <span>
              <strong>{e.pl}</strong>
              {extra && '+'}
              {site.prices[e.id].price} zł{size}
            </span>
          </button>
          {n > 0 && (
            <>
              <button type="button" className="count" aria-label={'Mniej: ' + e.pl} onClick={() => order.change(e.id, n - 1)}>
                −
              </button>
              <strong className="row-n" aria-live="polite">
                {n}
              </strong>
            </>
          )}
          <button type="button" className="count" aria-label={'Dodaj: ' + e.pl} disabled={n >= (extra ? order.cars : MAX)} onClick={() => order.change(e.id, n + 1)}>
            +
          </button>
        </div>
      )
    })}
  </div>
)

const Write = ({ order, phone }: { order: OrderState; phone: { href: string } }) => (
  <>
    <p>Wolisz napisać albo zadzwonić?</p>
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
  </>
)

type Props = { site: Site; order: OrderState; phone: { href: string; text: string }; onPolicy: () => void }

export const OrderSection = ({ site, order, phone, onPolicy }: Props) => {
  const { form, set, checked, step } = order
  const bad = (wrong: boolean) => (checked && wrong ? true : undefined)
  const sending = order.status === 'sending'
  const sent = order.status === 'sent'
  const [fallen, setFallen] = useState(false)
  const [more, setMore] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const done = useRef<HTMLDivElement>(null)

  const show = () => {
    const { top } = box.current!.getBoundingClientRect()
    if (top < 0 || top > innerHeight / 2) box.current!.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' })
  }

  useEffect(() => {
    if (!order.jump) return
    panel.current?.focus({ preventScroll: true })
    show()
  }, [order.jump])

  useEffect(() => {
    if (order.fail) box.current!.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' })
  }, [order.fail])

  useEffect(() => {
    if (!sent) return setFallen(false)
    done.current?.focus({ preventScroll: true })
    show()
    const timer = setTimeout(() => setFallen(true), 900)
    return () => clearTimeout(timer)
  }, [sent])

  const lines: Line[] = order.items.map((e, i) => ({ id: e.id, name: order.names[i], value: site.prices[e.id].price * e.n + ' zł' }))
  if (form.address.trim()) lines.push({ id: 'address', name: 'Adres', value: [form.address.trim(), form.district].filter(Boolean).join(', '), long: true })
  if (order.when) lines.push({ id: 'when', name: 'Termin', value: order.when, long: true })

  const notes = [step > 1 ? order.names.join(', ') : NOTES[0], step > 2 ? order.when : NOTES[1], NOTES[2]]
  const inTab = (home: boolean) => order.items.reduce((n, e) => n + ('inCar' in e && e.inCar ? 0 : 'x1' in e !== home ? e.n : 0), 0)
  const far = !!form.day && !order.near.includes(form.day)
  const problem =
    step === 1
      ? checked && order.empty && 'Zaznacz, co mam wyczyścić'
      : step === 2 && (checked || order.fell) && order.missing.length > 0 && 'Uzupełnij: ' + order.missing.join(', ')

  return (
    <section id="cena" className="order">
      <div className="order-top">
        <h2>Policz i zamów</h2>
        <p>Sprzątam na sucho, bez prania tapicerki. Głębokich plam i trudnych zapachów nie usuwam.</p>
      </div>
      <div className="order-grid">
        <div className="order-form" ref={box}>
          {sent ? (
            <div role="status" className="sent" tabIndex={-1} ref={done}>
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
          ) : (
            <>
              <ol className="steps">
                {STEPS.map((name, i) => (
                  <li key={name}>
                    <button type="button" className={step > i ? 'on' : undefined} aria-current={step === i + 1 ? 'step' : undefined} disabled={i + 1 > order.reach} onClick={() => order.go(i + 1)}>
                      <strong>{name}</strong>
                      <span>{notes[i]}</span>
                    </button>
                  </li>
                ))}
              </ol>

              <div key={step} className="step" ref={panel} tabIndex={-1} role="group" aria-label={STEPS[step - 1]}>
                {step === 1 && (
                  <>
                    <div className="what" role="group" aria-label="Co wyczyścić?">
                      {['Auto', 'Kanapa, materac i inne'].map((name, i) => (
                        <button key={name} type="button" aria-pressed={form.home === !!i} onClick={() => set({ home: !!i })}>
                          {name}
                          {inTab(!!i) > 0 && ` (${inTab(!!i)})`}
                        </button>
                      ))}
                    </div>
                    {form.home ? (
                      <>
                        <Rows list={EXTRAS.filter((e) => !e.inCar)} site={site} order={order} />
                        <p className="hint">
                          Odkurzam siedziska, oparcia, boki i szczeliny, materac z obu stron. W foteliku i wózku przecieram też plastik i stelaż. Większy mebel?{' '}
                          <a href={order.whatsapp} target="_blank" rel="noopener">
                            Wyślij zdjęcie
                          </a>
                          , cenę potwierdzę przed przyjazdem.
                        </p>
                        <p className="hint">Auto dodasz w pierwszej zakładce. Wszystko w jednym zamówieniu.</p>
                      </>
                    ) : (
                      <>
                        <Rows list={CARS} site={site} order={order} />
                        {order.cars > 0 && (
                          <>
                            <p className="label">Dolicz, jeśli trzeba</p>
                            <Rows list={EXTRAS.filter((e) => e.inCar)} site={site} order={order} />
                          </>
                        )}
                        <p className="hint">Kanapę, materac, fotelik i wózek dodasz w drugiej zakładce. Wszystko w jednym zamówieniu.</p>
                      </>
                    )}
                  </>
                )}

                {step === 2 && (
                  <div className="visit">
                    <div className="pair">
                      <div>
                        <label htmlFor="rejon">
                          Dzielnica <Must />
                        </label>
                        <select id="rejon" required value={form.district} aria-invalid={bad(!form.district)} aria-describedby="dojazd" onChange={(e) => set({ district: e.target.value })}>
                          <option value="">Wybierz dzielnicę</option>
                          {DISTRICTS.map((d) => (
                            <option key={d}>{d}</option>
                          ))}
                        </select>
                        <p id="dojazd" role="status" className="yes">
                          {districtYes(form.district)}
                        </p>
                      </div>
                      <div>
                        <label htmlFor="ulica">
                          Ulica i numer <Must />
                        </label>
                        <input id="ulica" type="text" required autoComplete="street-address" maxLength={120} value={form.address} aria-invalid={bad(!form.address.trim())} onChange={(e) => set({ address: e.target.value })} />
                      </div>
                    </div>
                    <fieldset>
                      <legend>
                        Dzień <Must />
                      </legend>
                      <div className="near">
                        {order.near.map((d) => (
                          <button key={d} type="button" aria-pressed={d === form.day} onClick={() => set({ day: d })}>
                            <span>{dayShort(d)}</span>
                            <strong>{dateShort(d)}</strong>
                          </button>
                        ))}
                        <div className={far ? 'other on' : 'other'}>
                          <span>{far ? dayShort(form.day) : 'Inny'}</span>
                          <strong>{far ? dateShort(form.day) : 'dzień'}</strong>
                          <input type="date" aria-label="Inny dzień" min={order.min} max={order.max} value={far ? form.day : ''} onChange={(e) => set({ day: e.target.value })} onClick={openPicker} />
                        </div>
                      </div>
                      {order.dayError && (
                        <p role="alert" className="error">
                          {order.dayError}
                        </p>
                      )}
                    </fieldset>
                    <fieldset>
                      <legend>
                        Godzina <Must />
                      </legend>
                      {order.hours.length > 0 && (
                        <div className="hours">
                          {order.hours.map((h) => (
                            <button key={h} type="button" aria-pressed={h === order.hour} onClick={() => set({ hour: h })}>
                              {h}
                            </button>
                          ))}
                        </div>
                      )}
                      <p className="hint">
                        {!form.day && 'Najpierw wybierz dzień. '}
                        {capital(hoursText(site.days))}. Widzisz tylko wolne godziny.
                      </p>
                    </fieldset>
                  </div>
                )}

                {step === 3 && (
                  <form id="kontakt-dane" onSubmit={order.submit} noValidate>
                    <div className="recap">
                      {lines.map((x) => (
                        <div key={x.id} className="bill-line long">
                          <span>{x.name}</span>
                          <span>{x.value}</span>
                        </div>
                      ))}
                    </div>
                    <div className="pair">
                      <div>
                        <label htmlFor="tel">
                          Telefon <Must />
                        </label>
                        <input id="tel" required type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={form.phone} aria-invalid={bad(order.phoneBad)} aria-describedby="telerr" onChange={(e) => set({ phone: e.target.value })} />
                        {checked && order.phoneBad && (
                          <p id="telerr" role="alert" className="error">
                            Wpisz numer, co najmniej 9 cyfr
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="imie">
                          Imię <span>(opcjonalnie)</span>
                        </label>
                        <input id="imie" type="text" autoComplete="given-name" maxLength={40} value={form.name} onChange={(e) => set({ name: e.target.value })} />
                      </div>
                    </div>
                    {more || form.model || form.comment ? (
                      <div className="pair">
                        {order.cars > 0 && (
                          <div>
                            <label htmlFor="model">{order.cars > 1 ? 'Marki i modele aut' : 'Marka i model auta'}</label>
                            <input id="model" type="text" maxLength={60} value={form.model} onChange={(e) => set({ model: e.target.value })} />
                          </div>
                        )}
                        <div>
                          <label htmlFor="uwagi">Uwagi</label>
                          <input id="uwagi" type="text" maxLength={300} value={form.comment} onChange={(e) => set({ comment: e.target.value })} />
                        </div>
                      </div>
                    ) : (
                      <button type="button" className="link" onClick={() => setMore(true)}>
                        {order.cars ? 'Dodaj model auta lub uwagi' : 'Dodaj uwagi'}
                      </button>
                    )}
                    <div className="trap" aria-hidden="true">
                      <label htmlFor="strona">Strona</label>
                      <input id="strona" type="text" tabIndex={-1} autoComplete="off" value={form.site} onChange={(e) => set({ site: e.target.value })} />
                    </div>
                    {(order.status === 'failed' || order.status === 'limit') && (
                      <p role="alert" className="error">
                        {order.status === 'limit' ? 'Nie mogę teraz przyjąć kolejnego zamówienia.' : 'Nie udało się wysłać.'} Twoje dane zostały. Wyślij zamówienie przez WhatsApp albo zadzwoń.
                      </p>
                    )}
                    <p className="small">
                      Potwierdzę termin wiadomością. Płatność po sprzątaniu: gotówka, BLIK lub przelew.{' '}
                      <a href="#prywatnosc" onClick={onPolicy}>
                        Polityka prywatności
                      </a>
                    </p>
                  </form>
                )}

                {problem && (
                  <p role="alert" className="error problem">
                    {problem}
                  </p>
                )}
              </div>

              <div className="next">
                {step < 3 ? (
                  <button className="btn press" type="button" onClick={order.next}>
                    {step === 1 ? 'Dalej: gdzie i kiedy' : 'Dalej: kontakt'}
                  </button>
                ) : (
                  <button className="btn press" type="submit" form="kontakt-dane" aria-disabled={sending}>
                    {sending ? 'Wysyłam' : 'Zamów za ' + order.total}
                  </button>
                )}
                {step > 1 && (
                  <button type="button" className="link" onClick={() => order.go(step - 1)}>
                    Wstecz
                  </button>
                )}
              </div>
              <div className="write">
                <Write order={order} phone={phone} />
              </div>
            </>
          )}
        </div>

        <aside aria-label="Podsumowanie" className={sent ? 'done' : undefined}>
          <div className={sent ? 'bill torn' : 'bill'}>
            <h3>Podsumowanie</h3>
            <Lines lines={lines} />
            {order.empty ? (
              <p className="bill-time">Zaznacz, co mam wyczyścić.</p>
            ) : (
              <div className="bill-time">
                <span>Czas pracy</span>
                <span>około {durationText(order.minutes)}</span>
              </div>
            )}
            <div className="bill-total">
              <span>Razem</span>
              <strong aria-hidden="true">
                <Sum sum={order.sum} />
              </strong>
              <span className="unseen" aria-live="polite">
                {order.total}
              </span>
            </div>
            {sent && (
              <div className="stamp" aria-hidden="true">
                <span>Zamówione na</span>
                <strong>{dateShort(order.booked.day)}</strong>
                <strong>{order.booked.hour}</strong>
              </div>
            )}
          </div>
          {!(sent && fallen) && (
            <div className={sent ? 'stub fall' : 'stub'} inert={sent}>
              <Write order={order} phone={phone} />
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}
