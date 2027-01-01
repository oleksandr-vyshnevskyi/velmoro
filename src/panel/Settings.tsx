import { type ReactNode, useEffect, useState } from 'react'
import { CARS, EXTRAS } from '../shared/catalog'
import { addDays, AHEAD, closedDay, holiday, isDay, resting, showPhone, validPhone, weekday } from '../shared/logic'
import type { Day, Faq, Off, PriceId, Settings, Source } from '../shared/types'
import { dateUa, HOLIDAY, plural } from '../shared/ukrainian'
import { ApiError, call } from './api'
import { HOURS } from './Orders'
import type { Ctx, Screen } from './Panel'

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']

const useDraft = <K extends keyof Settings>({ data, act }: Ctx, key: K) => {
  const saved = data.settings[key]
  const [draft, setDraft] = useState<Settings[K] | null>(null)
  const save = async (clean?: (v: Settings[K]) => Settings[K]) => {
    if (!draft) return
    const ok = await act(() => call('PUT', '/panel/settings', { [key]: clean ? clean(draft) : draft }), 'Збережено, на сайті вже нове', () => call('PUT', '/panel/settings', { [key]: saved }))
    if (ok) setDraft(null)
  }
  return { value: draft ?? saved, set: setDraft, dirty: draft !== null, reset: () => setDraft(null), save }
}

const Save = ({ show, disabled, onSave, onReset }: { show: boolean; disabled?: boolean; onSave: () => void; onReset: () => void }) =>
  show ? (
    <div className="save">
      <button className="b" type="button" onClick={onReset}>
        Не треба
      </button>
      <button className="b main" type="button" disabled={disabled} onClick={onSave}>
        Зберегти на сайт
      </button>
    </div>
  ) : null

export const Prices = (ctx: Ctx) => {
  const d = useDraft(ctx, 'prices')
  const set = (id: PriceId, part: { price?: number; min?: number }) => d.set({ ...d.value, [id]: { ...d.value[id], ...part } })
  const num = (v: number) => (Number.isNaN(v) ? '' : v)
  const bad = Object.values(d.value).some((p) => !(p.price >= 0) || !(p.min >= 0))
  const group = (name: string, list: { id: PriceId; ua: string }[]) => (
    <section className="card prices">
      <div className="head">
        <h2>{name}</h2>
        <span>Ціна, zł</span>
        <span>Хвилин</span>
      </div>
      {list.map((p) => (
        <div key={p.id}>
          <span>{p.ua}</span>
          <input className="in" type="number" inputMode="numeric" min="0" aria-label={p.ua + ', ціна'} value={num(d.value[p.id].price)} onChange={(e) => set(p.id, { price: e.target.valueAsNumber })} />
          <input className="in" type="number" inputMode="numeric" min="0" aria-label={p.ua + ', хвилин'} value={num(d.value[p.id].min)} onChange={(e) => set(p.id, { min: e.target.valueAsNumber })} />
        </div>
      ))}
    </section>
  )
  return (
    <>
      {group('Розмір авто', CARS)}
      {group('Доплати до авто', EXTRAS.filter((e) => e.inCar))}
      {group('Окремі послуги', EXTRAS.filter((e) => !e.inCar))}
      <Save show={d.dirty} disabled={bad} onReset={d.reset} onSave={() => void d.save()} />
    </>
  )
}

const DaysOff = ({ data, act }: Ctx) => {
  const [day, setDay] = useState('')
  const { off, days } = data.settings
  const today = data.now.day
  const soon = Array.from({ length: AHEAD + 1 }, (_, i) => addDays(today, i)).filter((d) => holiday(d) && days[weekday(d)].on)
  const list = [...new Set([...soon, ...off.closed.filter((d) => d >= today)])].sort()
  const save = (next: Off, text: string) => act(() => call('PUT', '/panel/settings', { off: next }), text, () => call('PUT', '/panel/settings', { off }))
  const close = (d: string) => save({ closed: holiday(d) ? off.closed : [...off.closed, d], open: off.open.filter((x) => x !== d) }, dateUa(d) + ' закрито на сайті')
  const open = (d: string) => save({ closed: off.closed.filter((x) => x !== d), open: holiday(d) ? [...off.open, d] : off.open }, dateUa(d) + ' відкрито на сайті')
  const add = async () => {
    if (await close(day)) setDay('')
  }
  return (
    <section className="card">
      <h2>Окремі вихідні</h2>
      <p>Свята в Польщі закриті самі. Якщо працюєш у свято, відкрий цей день.</p>
      <div className="offs">
        {list.map((d) => {
          const shut = closedDay(off, d)
          const count = data.orders.filter((o) => o.status < 2 && o.day === d).length
          return (
            <div key={d}>
              <span>
                <strong>
                  {DAYS[weekday(d)]}, {dateUa(d)}
                </strong>
                <span className="dim">{[shut ? 'Вихідний' : 'Працюю', HOLIDAY[holiday(d)]].filter(Boolean).join(', ')}</span>
                {shut && count > 0 && <span className="bad">На цей день є {plural(count, 'заявка', 'заявки', 'заявок')}</span>}
              </span>
              <button className="b" type="button" aria-label={(shut ? 'Відкрити ' : 'Закрити ') + dateUa(d)} onClick={() => void (shut ? open(d) : close(d))}>
                {shut ? 'Відкрити' : 'Закрити'}
              </button>
            </div>
          )
        })}
      </div>
      <label className="lb" htmlFor="offday">
        Закрити ще один день
      </label>
      <div className="day-hour">
        <input className="in" id="offday" type="date" min={today} value={day} onChange={(e) => setDay(e.target.value)} />
        <button className="b main" type="button" disabled={!day || day < today || closedDay(off, day)} onClick={() => void add()}>
          Закрити
        </button>
      </div>
      {day && closedDay(off, day) && <p className="dim">Цей день уже закритий.</p>}
    </section>
  )
}

export const Schedule = (ctx: Ctx) => {
  const { data, act } = ctx
  const d = useDraft(ctx, 'days')
  const rest = data.settings.rest
  const away = resting(rest, data.now.day)
  const tomorrow = addDays(data.now.day, 1)
  const setRest = (on: boolean, back: string) => act(() => call('PUT', '/panel/settings', { rest: { on, back } }), on ? 'На сайті вже видно відпустку' : 'Сайт приймає заявки')
  const set = (i: number, part: Partial<Day>) => d.set(d.value.map((x, k) => (k === i ? { ...x, ...part } : x)))
  const bad = d.value.some((x) => x.on && x.a >= x.b)
  const select = (i: number, key: 'a' | 'b', label: string) => (
    <select className="in" aria-label={DAYS[i] + label} value={d.value[i][key]} onChange={(e) => set(i, { [key]: e.target.value })}>
      {HOURS.map((h) => (
        <option key={h}>{h}</option>
      ))}
    </select>
  )
  return (
    <>
      <section className="card">
        <button type="button" role="switch" aria-checked={!away} className="switch" onClick={() => void setRest(!away, addDays(data.now.day, 7))}>
          <strong>Приймаю заявки</strong>
          <span>
            <span />
          </span>
        </button>
        {away ? (
          <>
            <label className="lb" htmlFor="bk">
              Коли повернешся
            </label>
            <input className="in" id="bk" type="date" min={tomorrow} value={rest.back} onChange={(e) => e.target.value >= tomorrow && void setRest(true, e.target.value)} />
            <p>На сайті буде напис, що ти зараз не приймаєш. Заявки на пізніше все одно прийдуть. У цей день усе увімкнеться саме.</p>
          </>
        ) : (
          <p>Сайт приймає заявки. Вимкни, якщо захворів, їдеш у відпустку або немає вільного часу.</p>
        )}
      </section>
      <section className="card days">
        <h2>Години роботи</h2>
        {d.value.map((x, i) => (
          <div key={DAYS[i]}>
            <label className="check">
              <input type="checkbox" checked={x.on} onChange={() => set(i, { on: !x.on })} />
              <strong>{DAYS[i]}</strong>
            </label>
            {x.on ? (
              <>
                {select(i, 'a', ', початок')}
                {select(i, 'b', ', кінець')}
              </>
            ) : (
              <span className="dim">Вихідний</span>
            )}
          </div>
        ))}
        {bad && (
          <p role="alert" className="bad">
            Кінець роботи має бути пізніше за початок.
          </p>
        )}
        <p>Ці години видно на сайті. Замовити можна лише так, щоб ти встиг закінчити до кінця дня.</p>
      </section>
      <DaysOff {...ctx} />
      <Save show={d.dirty} disabled={bad} onReset={d.reset} onSave={() => void d.save()} />
    </>
  )
}

const TelegramCard = ({ data, act, say }: Ctx) => {
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  const connect = async () => {
    setError('')
    try {
      setLink((await call<{ link: string }>('POST', '/panel/telegram')).link)
    } catch (e) {
      const code = e instanceof ApiError ? e.code : ''
      setError(code === 'token' ? 'Ще не додано токен бота.' : code === 'hook' ? 'Telegram не відповів. Це працює тільки на опублікованому сайті.' : 'Не вийшло. Спробуй ще раз.')
    }
  }
  const test = async () => {
    const { ok } = await call<{ ok: boolean }>('POST', '/panel/telegram/test').catch(() => ({ ok: false }))
    say(ok ? 'Повідомлення надіслано' : 'Повідомлення не дійшло. Підключи ще раз.')
  }
  return (
    <section className="card">
      <h2>Заявки в Telegram</h2>
      <p>{data.telegram ? 'Підключено. Нові заявки приходять у бот.' : 'Не підключено. Заявки видно тільки в панелі.'}</p>
      <div className="stack tight">
        {link ? (
          <a className="b main" href={link} target="_blank" rel="noopener">
            Відкрити бот і натиснути Start
          </a>
        ) : (
          <button className={data.telegram ? 'b' : 'b main'} type="button" onClick={() => void connect()}>
            {data.telegram ? 'Підключити ще один телефон' : 'Підключити Telegram'}
          </button>
        )}
        {data.telegram && (
          <>
            <button className="b" type="button" onClick={() => void test()}>
              Надіслати перевірку
            </button>
            <button className="b danger" type="button" onClick={() => void act(() => call('DELETE', '/panel/telegram'), 'Telegram відключено')}>
              Відключити
            </button>
          </>
        )}
      </div>
      {link && <p className="dim">Посилання для одного телефона, діє годину. Для іншого онови сторінку і натисни ще раз.</p>}
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
    </section>
  )
}

export const Contacts = (ctx: Ctx) => {
  const d = useDraft(ctx, 'contacts')
  const v = d.value
  const badPhone = !validPhone(v.phone) || !validPhone(v.whatsapp)
  const badGoogle = !!v.google.trim() && !v.google.trim().startsWith('https://')
  const field = (id: keyof typeof v, name: string, type: string, hint?: string) => (
    <div>
      <label className="lb" htmlFor={id}>
        {name}
      </label>
      <input className="in" id={id} type={type} value={v[id]} onChange={(e) => d.set({ ...v, [id]: e.target.value })} />
      {hint && <p className="dim">{hint}</p>}
    </div>
  )
  return (
    <>
      <section className="card fields">
        {field('phone', 'Телефон', 'tel')}
        {field('whatsapp', 'Номер WhatsApp', 'tel')}
        {field('telegram', 'Ім’я в Telegram', 'text', 'Наприклад @velmoro. Якщо порожньо, сайт відкриє чат за номером телефону.')}
        {field('google', 'Посилання на відгуки Google', 'url', 'Додається до повідомлення, коли просиш відгук.')}
        {(badPhone || badGoogle) && (
          <p role="alert" className="bad">
            {badPhone ? 'Перевір номер, у ньому замало цифр.' : 'Посилання має починатися з https://'}
          </p>
        )}
      </section>
      <TelegramCard {...ctx} />
      <Save show={d.dirty} disabled={badPhone || badGoogle} onReset={d.reset} onSave={() => void d.save((x) => ({ ...x, phone: showPhone(x.phone), whatsapp: showPhone(x.whatsapp), google: x.google.trim() }))} />
    </>
  )
}

export const FaqEditor = (ctx: Ctx) => {
  const d = useDraft(ctx, 'faq')
  const set = (i: number, part: Partial<Faq>) => d.set(d.value.map((x, k) => (k === i ? { ...x, ...part } : x)))
  const half = d.value.some((f) => !f.q.trim() !== !f.a.trim())
  return (
    <>
      <p>Пиши польською, так побачать клієнти.</p>
      <div className="stack">
        {d.value.map((f, i) => (
          <section key={i} className="card">
            <label className="lb first" htmlFor={'fq' + i}>
              Питання
            </label>
            <input className="in" id={'fq' + i} lang="pl" value={f.q} onChange={(e) => set(i, { q: e.target.value })} />
            <label className="lb" htmlFor={'fa' + i}>
              Відповідь
            </label>
            <textarea className="in" id={'fa' + i} lang="pl" value={f.a} onChange={(e) => set(i, { a: e.target.value })} />
            <div className="tools">
              <button type="button" className="bad" onClick={() => d.set(d.value.filter((_, k) => k !== i))}>
                Видалити
              </button>
            </div>
          </section>
        ))}
        <button className="b white" type="button" onClick={() => d.set([...d.value, { q: '', a: '' }])}>
          Додати питання
        </button>
      </div>
      <Save show={d.dirty} disabled={half} onReset={d.reset} onSave={() => void d.save((list) => list.filter((f) => f.q.trim()))} />
    </>
  )
}

const RANGES = [7, 30, 90]
const RANGE = 'velmoro-range'
type Range = { days: number; from: string; to: string }

const readRange = (today: string): Range => {
  const range = { days: 30, from: addDays(today, -29), to: today }
  try {
    const saved = JSON.parse(localStorage.getItem(RANGE) ?? '') as Range
    if (RANGES.includes(saved.days)) return { ...range, days: saved.days }
    if (saved.days === 0 && isDay(saved.from) && (!saved.to || isDay(saved.to))) return { days: 0, from: saved.from, to: saved.to || today }
  } catch {
    return range
  }
  return range
}

const Numbers = ({ name, s }: { name: string; s: Omit<Source, 'source'> }) => (
  <article className="card">
    <div className="row">
      <strong>{name}</strong>
      <span className="big">{s.sum} zł</span>
    </div>
    <p>Зайшли на сайт: {s.visits}</p>
    <p>
      Натиснули «подзвонити»: {s.calls}, WhatsApp і Telegram: {s.chats}
    </p>
    <p>
      Заявок: {s.orders}, готових: {s.done}
    </p>
  </article>
)

export const Sources = ({ data, reload }: Ctx) => {
  const today = data.now.day
  const [range, setRange] = useState(() => readRange(today))
  const [list, setList] = useState<Source[] | null>(null)
  const [error, setError] = useState(false)
  const from = range.days ? addDays(today, 1 - range.days) : range.from
  const to = range.days ? today : range.to
  const wrong = from > to

  const pick = (next: Range) => {
    setRange(next)
    try {
      localStorage.setItem(RANGE, JSON.stringify({ ...next, to: next.to === today ? '' : next.to }))
    } catch {
      return
    }
  }

  useEffect(() => {
    if (wrong) return
    let old = false
    call<Source[]>('GET', `/panel/sources?from=${from}&to=${to}`)
      .then((next) => {
        if (old) return
        setList(next)
        setError(false)
      })
      .catch((e) => {
        if (old) return
        if (e instanceof ApiError && e.status === 401) void reload()
        else setError(true)
      })
    return () => {
      old = true
    }
  }, [from, to, wrong, data, reload])

  const total = { orders: 0, done: 0, sum: 0, visits: 0, calls: 0, chats: 0 }
  for (const s of list ?? []) for (const key of Object.keys(total) as (keyof typeof total)[]) total[key] += s[key]

  return (
    <>
      <section className="card range">
        <div role="group" aria-label="За який час" className="segs">
          {RANGES.map((days) => (
            <button key={days} type="button" aria-pressed={range.days === days} onClick={() => pick({ days, from: range.from, to: range.to })}>
              {plural(days, 'день', 'дні', 'днів')}
            </button>
          ))}
          <button type="button" aria-pressed={!range.days} onClick={() => range.days && pick({ days: 0, from, to })}>
            Свої дати
          </button>
        </div>
        {!range.days && (
          <div className="two">
            <div>
              <label className="lb first" htmlFor="rf">
                З якого дня
              </label>
              <input className="in" id="rf" type="date" max={today} value={range.from} onChange={(e) => e.target.value && pick({ ...range, from: e.target.value })} />
            </div>
            <div>
              <label className="lb first" htmlFor="rt">
                По який день
              </label>
              <input className="in" id="rt" type="date" max={today} value={range.to} onChange={(e) => e.target.value && pick({ ...range, to: e.target.value })} />
            </div>
          </div>
        )}
        {wrong && (
          <p role="alert" className="bad">
            Перший день пізніше за останній.
          </p>
        )}
        {error && (
          <p role="alert" className="bad">
            Не вийшло завантажити. Перевір інтернет.
          </p>
        )}
        <p className="dim">Заявка рахується в той день, коли прийшла. Гроші тільки за готові заявки.</p>
      </section>
      {!wrong && list && (
        <div className="stack">
          {list.length > 1 && <Numbers name="Разом" s={total} />}
          {list.map((s) => (
            <Numbers key={s.source} name={s.source} s={s} />
          ))}
          {!list.length && <p className="empty">За ці дні нікого не було.</p>}
        </div>
      )}
      <section className="card">
        <h2>Як це рахувати</h2>
        <p>До адреси сайту додай позначку, і тут буде видно, звідки прийшла людина:</p>
        <p className="text">
          {location.origin}/?z=olx
          <br />
          {location.origin}/?z=tg-mokotow
          <br />
          {location.origin}/?z=wizytowka
        </p>
      </section>
    </>
  )
}

const csv = (rows: (string | number)[][]) =>
  '\ufeff' + rows.map((r) => r.map((v) => '"' + String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"').join(';')).join('\r\n')

export const Actions = ({ data, onExit }: Ctx & { onExit: () => void }) => {
  const save = () => {
    const rows = data.clients.map((c) => [c.name, showPhone(c.phone).slice(1), c.place, c.visits.length, c.visits[0]?.day ?? '', c.visits.reduce((n, v) => n + v.sum, 0), c.allowed ? 'так' : 'ні'])
    const url = URL.createObjectURL(new Blob([csv([['Ім’я', 'Телефон', 'Де', 'Скільки разів', 'Останній раз', 'Разом, zł', 'Можна нагадувати'], ...rows])], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `velmoro-clients-${data.now.day}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="stack tight">
      <a className="b white" href="/" target="_blank" rel="noopener">
        Відкрити сайт
      </a>
      <button className="b white" type="button" disabled={!data.clients.length} onClick={save}>
        Завантажити базу клієнтів
      </button>
      <button className="link" type="button" onClick={() => void call('POST', '/logout').finally(onExit)}>
        Вийти
      </button>
      <button className="link" type="button" onClick={() => void call('DELETE', '/panel/sessions').then(onExit, () => undefined)}>
        Вийти на всіх пристроях
      </button>
    </div>
  )
}

export const More = (ctx: Ctx & { onExit: () => void }) => {
  const { data, go } = ctx
  const shown = data.reviews.filter((r) => !r.hidden).length
  const away = resting(data.settings.rest, data.now.day)
  const items: [Screen, string, ReactNode][] = [
    ['off', 'Графік', away ? 'Зараз відпустка' : 'Години роботи, вихідні, відпустка'],
    ['contacts', 'Контакти', data.telegram ? 'Телефон, WhatsApp, Telegram' : 'Підключи Telegram, щоб отримувати заявки'],
    ['reviews', 'Відгуки', shown ? 'На сайті: ' + shown : 'Поки немає'],
    ['faq', 'Питання', 'Відповіді на часті питання'],
    ['sources', 'Звідки клієнти', 'Що приносить заявки'],
  ]
  return (
    <>
      <nav aria-label="Інші розділи" className="list">
        {items.map(([key, name, text]) => (
          <button key={key} type="button" className="item" onClick={() => go(key)}>
            <span>
              <strong>{name}</strong>
              <span className="dim">{text}</span>
            </span>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M9 5L16 12L9 19" />
            </svg>
          </button>
        ))}
      </nav>
      <Actions {...ctx} />
    </>
  )
}
