import { useState } from 'react'
import { addDays, digits, showPhone, whatsappLink } from '../shared/logic'
import type { Client } from '../shared/types'
import { carUa, dateUa, plural, REMIND } from '../shared/ukrainian'
import { call } from './api'
import type { Ctx } from './Panel'

const REMIND_AFTER = 45

const last = (c: Client, today: string) => {
  const day = c.visits[0]?.day
  if (!day) return { text: 'Новий', late: false }
  if (day <= addDays(today, -REMIND_AFTER)) return { text: 'Час нагадати', late: true }
  const days = Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000)
  if (days <= 0) return { text: 'сьогодні', late: false }
  return { text: plural(days, 'день', 'дні', 'днів') + ' тому', late: false }
}

export const Clients = ({ data, act }: Ctx) => {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState('')
  const [sure, setSure] = useState('')
  const need = q.trim().toLowerCase()
  const nums = need.replace(/\D/g, '')
  const list = data.clients
    .filter((c) => !need || (c.name + ' ' + c.place + ' ' + carUa(c.car)).toLowerCase().includes(need) || (nums.length > 2 && c.phone.includes(nums)))
    .sort((a, b) => Number(last(b, data.now.day).late) - Number(last(a, data.now.day).late) || (b.visits[0]?.day ?? '9').localeCompare(a.visits[0]?.day ?? '9'))

  return (
    <>
      <label htmlFor="q" className="hide">
        Пошук клієнта
      </label>
      <input className="in white" id="q" type="search" placeholder="Ім’я, телефон або район" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="list">
        {list.map((c) => {
          const l = last(c, data.now.day)
          const on = open === c.phone
          return (
            <div key={c.phone}>
              <button type="button" className="item" aria-expanded={on} onClick={() => setOpen(on ? '' : c.phone)}>
                <span>
                  <strong>{c.name || showPhone(c.phone)}</strong>
                  <span className="dim">{[carUa(c.car), c.place].filter(Boolean).join(', ')}</span>
                </span>
                <span className="right">
                  <strong>{c.visits.length ? plural(c.visits.length, 'раз', 'рази', 'разів') : 'Ще не був'}</strong>
                  <span className={l.late ? 'bad' : 'dim'}>{l.text}</span>
                </span>
              </button>
              {on && (
                <div className="inside">
                  <p>{showPhone(c.phone)}</p>
                  <p>{c.visits.length ? c.visits.map((v) => `${dateUa(v.day)}, ${v.sum} zł.`).join(' ') : 'Перше замовлення ще попереду.'}</p>
                  <label className="check">
                    <input type="checkbox" checked={c.allowed} onChange={() => void act(() => call('PATCH', '/panel/clients/' + c.phone, { allowed: !c.allowed }))} />
                    <span>Клієнт дозволив нагадувати</span>
                  </label>
                  <div className="two">
                    <a className="b" href={'tel:+' + digits(c.phone)}>
                      Подзвонити
                    </a>
                    {c.allowed && (
                      <a className="b ink" href={whatsappLink(c.phone, REMIND)} target="_blank" rel="noopener">
                        Нагадати
                      </a>
                    )}
                  </div>
                  {sure === c.phone ? (
                    <div className="two sure">
                      <button className="b" type="button" onClick={() => setSure('')}>
                        Залишити
                      </button>
                      <button className="b danger" type="button" onClick={() => void act(() => call('DELETE', '/panel/clients/' + c.phone), 'Клієнта і його заявки видалено')}>
                        Видалити назавжди
                      </button>
                    </div>
                  ) : (
                    <button className="link" type="button" onClick={() => setSure(c.phone)}>
                      Видалити дані клієнта
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
        {!list.length && <p className="empty">{need ? 'Нікого не знайшли. Перевір ім’я або номер.' : 'Клієнти з’являться тут після першої заявки.'}</p>}
      </div>
    </>
  )
}
