import { Hono } from 'hono'
import { reviewItem } from '../shared/catalog'
import { addDays, digits, isDay, listOf, quote, readItems, validPhone, warsaw } from '../shared/logic'
import type { CarId, Client, ExtraId, Order, PanelData, Review, Settings, Source } from '../shared/types'
import { token } from './crypto'
import { getSettings, readOrder, setKv, touchSite } from './db'
import type { Env } from './env'
import { api, connect, getChats, send } from './telegram'

export const panel = new Hono<{ Bindings: Env }>()

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const int = (v: unknown, max: number) => Math.min(max, Math.max(0, Math.round(Number(v)) || 0))
const midnight = (day: string) => {
  const t = Date.parse(day + 'T00:00:00Z') - 7_200_000
  return warsaw(t).day === day ? t : t + 3_600_000
}
const isHour = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

panel.get('/data', async (c) => {
  const db = c.env.DB
  const now = warsaw()
  const [settings, orders, clients, works, reviews, chats] = await Promise.all([
    getSettings(db),
    db.prepare('SELECT * FROM orders WHERE status != 3 ORDER BY status, day, hour').all(),
    db.prepare('SELECT * FROM clients').all<{ phone: string; name: string; allowed: number; reminded: number }>(),
    db.prepare('SELECT id, name, hidden, before_id, after_id FROM works WHERE deleted = 0 ORDER BY pos DESC').all<{ id: number; name: string; hidden: number; before_id: string; after_id: string }>(),
    db.prepare('SELECT id, name, text, source, car, hidden FROM reviews WHERE deleted = 0 ORDER BY id DESC').all<Review>(),
    getChats(c.env),
  ])
  const list = orders.results.map(readOrder)
  const people = new Map<string, Client>()
  for (const p of clients.results) people.set(p.phone, { phone: p.phone, name: p.name, allowed: !!p.allowed, reminded: p.reminded, car: '', place: '', visits: [] })
  for (const o of [...list].sort((a, b) => b.day.localeCompare(a.day))) {
    const p = people.get(o.phone)
    if (!p) continue
    if (!p.place) {
      p.car = o.car
      p.place = o.district || o.address
    }
    if (o.status === 2) p.visits.push({ day: o.day, sum: o.sum })
  }
  const data: PanelData = {
    settings,
    orders: [...list.filter((o) => o.status < 2), ...list.filter((o) => o.status === 2).reverse().slice(0, 60)],
    clients: [...people.values()],
    works: works.results.map((w) => ({ id: w.id, name: w.name, hidden: !!w.hidden, before: '/api/photo/' + w.before_id, after: '/api/photo/' + w.after_id })),
    reviews: reviews.results.map((r) => ({ ...r, hidden: !!r.hidden })),
    telegram: chats.list.length > 0,
    now: { day: now.day, hour: Math.floor(now.minutes / 60) },
  }
  return c.json(data)
})

panel.get('/sources', async (c) => {
  const db = c.env.DB
  const from = c.req.query('from') ?? ''
  const to = c.req.query('to') ?? ''
  if (!isDay(from) || !isDay(to) || from > to) return c.json({ error: 'bad' }, 400)
  const [bySource, clicks] = await Promise.all([
    db.prepare("SELECT source, count(*) AS orders, sum(status = 2) AS done, sum(CASE WHEN status = 2 THEN sum ELSE 0 END) AS sum FROM orders WHERE created >= ? AND created < ? GROUP BY source").bind(midnight(from), midnight(addDays(to, 1))).all<{ source: string; orders: number; done: number; sum: number }>(),
    db.prepare("SELECT source, sum(CASE WHEN kind = 'call' THEN count ELSE 0 END) AS calls, sum(CASE WHEN kind IN ('whatsapp', 'telegram') THEN count ELSE 0 END) AS chats, sum(CASE WHEN kind = 'visit' THEN count ELSE 0 END) AS visits FROM clicks WHERE day BETWEEN ? AND ? GROUP BY source").bind(from, to).all<{ source: string; calls: number; chats: number; visits: number }>(),
  ])
  const sources = new Map<string, Source>()
  const at = (name: string) => {
    const key = name || 'Сайт'
    if (!sources.has(key)) sources.set(key, { source: key, orders: 0, done: 0, sum: 0, visits: 0, calls: 0, chats: 0 })
    return sources.get(key)!
  }
  for (const s of bySource.results) {
    const row = at(s.source)
    row.orders += s.orders
    row.done += s.done
    row.sum += s.sum
  }
  for (const s of clicks.results) {
    const row = at(s.source)
    row.calls += s.calls
    row.chats += s.chats
    row.visits += s.visits
  }
  return c.json([...sources.values()].sort((a, b) => b.orders - a.orders || b.calls + b.chats - a.calls - a.chats || b.visits - a.visits))
})

panel.post('/orders', async (c) => {
  const b = await c.req.json<Record<string, unknown>>()
  const phone = text(b.phone, 30)
  const count = readItems(b)
  if (!validPhone(phone) || !count || !isDay(String(b.day)) || !isHour(b.hour)) return c.json({ error: 'bad' }, 400)
  const { car, extras } = listOf(count)
  const { prices } = await getSettings(c.env.DB)
  const q = quote(prices, count)
  const name = text(b.name, 40)
  const id = digits(phone)
  const row = await c.env.DB.prepare(
    'INSERT INTO orders (created, status, name, phone, car, extras, address, day, hour, minutes, sum, source, notified) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1) RETURNING *',
  )
    .bind(Date.now(), name, id, car, JSON.stringify(extras), text(b.address, 120), String(b.day), b.hour, q.minutes, q.sum, text(b.source, 30) || 'Дзвінок')
    .first()
  await c.env.DB.prepare("INSERT INTO clients (phone, name) VALUES (?1, ?2) ON CONFLICT (phone) DO UPDATE SET name = CASE WHEN ?2 != '' THEN ?2 ELSE name END").bind(id, name).run()
  return c.json(readOrder(row!))
})

panel.patch('/orders/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const b = await c.req.json<Partial<Record<keyof Order, unknown>>>()
  const set: [string, string | number][] = []
  if (b.status !== undefined && [0, 1, 2, 3].includes(Number(b.status))) set.push(['status', Number(b.status)])
  if (b.name !== undefined) set.push(['name', text(b.name, 40)])
  if (b.note !== undefined) set.push(['note', text(b.note, 500)])
  if (b.address !== undefined) set.push(['address', text(b.address, 120)])
  if (b.sum !== undefined) set.push(['sum', int(b.sum, 100_000)])
  if (b.day !== undefined && isDay(String(b.day))) set.push(['day', String(b.day)])
  if (isHour(b.hour)) set.push(['hour', b.hour])
  if (!set.length) return c.json({ error: 'bad' }, 400)
  const row = await c.env.DB.prepare(`UPDATE orders SET ${set.map(([k]) => k + ' = ?').join(', ')} WHERE id = ? RETURNING *`)
    .bind(...set.map(([, v]) => v), id)
    .first()
  if (!row) return c.json({ error: 'none' }, 404)
  const order = readOrder(row)
  if (b.name !== undefined && order.name) await c.env.DB.prepare('UPDATE clients SET name = ? WHERE phone = ?').bind(order.name, order.phone).run()
  return c.json(order)
})

panel.patch('/clients/:phone', async (c) => {
  const { allowed } = await c.req.json<{ allowed: boolean }>()
  await c.env.DB.prepare('UPDATE clients SET allowed = ? WHERE phone = ?').bind(allowed ? 1 : 0, c.req.param('phone')).run()
  return c.json({ ok: true })
})

panel.delete('/clients/:phone', async (c) => {
  const phone = c.req.param('phone')
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM clients WHERE phone = ?').bind(phone),
    c.env.DB.prepare('DELETE FROM orders WHERE phone = ?').bind(phone),
  ])
  return c.json({ ok: true })
})

panel.put('/settings', async (c) => {
  const b = await c.req.json<Partial<Settings>>()
  const now = await getSettings(c.env.DB)
  const next: Settings = { ...now }
  if (b.prices) {
    next.prices = { ...now.prices }
    for (const id of Object.keys(now.prices) as (CarId | ExtraId)[]) {
      const p = b.prices[id]
      if (p) next.prices[id] = { price: int(p.price, 100_000), min: int(p.min, 1440) }
    }
  }
  if (Array.isArray(b.days) && b.days.length === 7 && b.days.every((d) => isHour(d.a) && isHour(d.b))) {
    next.days = b.days.map((d) => ({ on: !!d.on && d.a < d.b, a: d.a, b: d.b }))
  }
  if (b.rest) next.rest = { on: !!b.rest.on, back: isDay(b.rest.back) ? b.rest.back : now.rest.back }
  if (b.off && Array.isArray(b.off.closed) && Array.isArray(b.off.open)) {
    const today = warsaw().day
    const clean = (list: unknown[]) => [...new Set(list.map(String))].filter((d) => isDay(d) && d >= today).sort().slice(0, 200)
    next.off = { closed: clean(b.off.closed), open: clean(b.off.open) }
  }
  if (b.contacts) {
    if (!validPhone(b.contacts.phone) || !validPhone(b.contacts.whatsapp)) return c.json({ error: 'phone' }, 400)
    const google = text(b.contacts.google, 300)
    next.contacts = {
      phone: text(b.contacts.phone, 30),
      whatsapp: text(b.contacts.whatsapp, 30),
      telegram: text(b.contacts.telegram, 60),
      google: /^https:\/\//.test(google) ? google : '',
    }
  }
  if (Array.isArray(b.faq)) next.faq = b.faq.slice(0, 40).map((f) => ({ q: text(f.q, 200), a: text(f.a, 1000) })).filter((f) => f.q && f.a)
  await setKv(c.env.DB, 'settings', next)
  await touchSite(c.env.DB)
  return c.json(next)
})

panel.post('/photo', async (c) => {
  const type = c.req.header('content-type') ?? ''
  if (!/^image\/(jpeg|webp|png)$/.test(type)) return c.json({ error: 'type' }, 400)
  const data = await c.req.arrayBuffer()
  if (!data.byteLength || data.byteLength > 1_500_000) return c.json({ error: 'size' }, 413)
  const id = token().slice(0, 24)
  await c.env.DB.prepare('INSERT INTO photos (id, type, data, created) VALUES (?, ?, ?, ?)').bind(id, type, data, Date.now()).run()
  return c.json({ id })
})

panel.post('/works', async (c) => {
  const b = await c.req.json<{ name: string; before: string; after: string }>()
  const found = await c.env.DB.prepare('SELECT count(*) AS n FROM photos WHERE id IN (?, ?)').bind(b.before, b.after).first<{ n: number }>()
  if (found?.n !== 2 || !text(b.name, 60)) return c.json({ error: 'bad' }, 400)
  await c.env.DB.prepare('INSERT INTO works (name, pos, before_id, after_id) VALUES (?1, (SELECT coalesce(max(pos), 0) + 1 FROM works), ?2, ?3)').bind(text(b.name, 60), b.before, b.after).run()
  await touchSite(c.env.DB)
  return c.json({ ok: true })
})

panel.patch('/works/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const b = await c.req.json<{ hidden?: boolean; deleted?: boolean; swap?: number }>()
  const db = c.env.DB
  if (b.hidden !== undefined) await db.prepare('UPDATE works SET hidden = ? WHERE id = ?').bind(b.hidden ? 1 : 0, id).run()
  if (b.deleted !== undefined) await db.prepare('UPDATE works SET deleted = ? WHERE id = ?').bind(b.deleted ? Date.now() : 0, id).run()
  if (b.swap !== undefined) {
    const { results } = await db.prepare('SELECT id, pos FROM works WHERE id IN (?, ?)').bind(id, b.swap).all<{ id: number; pos: number }>()
    if (results.length === 2) {
      await db.batch([
        db.prepare('UPDATE works SET pos = ? WHERE id = ?').bind(results[1].pos, results[0].id),
        db.prepare('UPDATE works SET pos = ? WHERE id = ?').bind(results[0].pos, results[1].id),
      ])
    }
  }
  await touchSite(db)
  return c.json({ ok: true })
})

panel.post('/reviews', async (c) => {
  const b = await c.req.json<Record<string, unknown>>()
  const name = text(b.name, 60)
  const body = text(b.text, 3000)
  if (!name || !body) return c.json({ error: 'bad' }, 400)
  await c.env.DB.prepare('INSERT INTO reviews (created, name, text, source, car) VALUES (?, ?, ?, ?, ?)')
    .bind(Date.now(), name, body, text(b.source, 30) || 'Google', reviewItem(String(b.car))?.id ?? '')
    .run()
  await touchSite(c.env.DB)
  return c.json({ ok: true })
})

panel.patch('/reviews/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const b = await c.req.json<{ hidden?: boolean; deleted?: boolean; car?: string }>()
  if (b.car !== undefined) await c.env.DB.prepare('UPDATE reviews SET car = ? WHERE id = ?').bind(reviewItem(String(b.car))?.id ?? '', id).run()
  if (b.hidden !== undefined) await c.env.DB.prepare('UPDATE reviews SET hidden = ? WHERE id = ?').bind(b.hidden ? 1 : 0, id).run()
  if (b.deleted !== undefined) await c.env.DB.prepare('UPDATE reviews SET deleted = ? WHERE id = ?').bind(b.deleted ? Date.now() : 0, id).run()
  await touchSite(c.env.DB)
  return c.json({ ok: true })
})

panel.post('/telegram', async (c) => {
  if (!c.env.TELEGRAM_TOKEN) return c.json({ error: 'token' }, 400)
  const link = await connect(c.env, new URL(c.req.url).origin)
  return link ? c.json({ link }) : c.json({ error: 'hook' }, 502)
})

panel.post('/telegram/test', async (c) => c.json({ ok: await send(c.env, 'Перевірка. Повідомлення з сайту приходять.') }))

panel.delete('/telegram', async (c) => {
  await api(c.env, 'deleteWebhook', {})
  await setKv(c.env.DB, 'telegram', { list: [], origin: '' })
  return c.json({ ok: true })
})
