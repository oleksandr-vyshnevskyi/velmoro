import type { ExecutionContext } from '@cloudflare/workers-types'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { DISTRICTS } from '../shared/catalog'
import { digits, freeHours, GAP, isDay, listOf, quote, readItems, toMin, validPhone, warsaw } from '../shared/logic'
import type { OrderInput } from '../shared/types'
import { code, same, sha, token } from './crypto'
import { allow, dropKv, getBusy, getKv, getSettings, readOrder, setKv } from './db'
import type { Env } from './env'
import { lostPage, sitePage } from './page'
import { panel } from './panel'
import { getChats, hookSecret, hourly, notifyOrder, onUpdate, send } from './telegram'

const COOKIE = 'velmoro'
const TRY = 'velmoro-code'
const YEAR = 31_536_000
const BOT = /bot|crawl|spider|headless|lighthouse|inspection|externalhit|preview/i

const app = new Hono<{ Bindings: Env }>()

const SAFE = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const network = (ip: string) => {
  if (!ip.includes(':')) return ip
  const [head, tail = ''] = ip.split('::')
  const a = head.split(':').filter(Boolean)
  const b = tail.split(':').filter(Boolean)
  const full = ip.includes('::') ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':')
}

const who = (c: { req: { header: (n: string) => string | undefined } }) => sha('ip:' + network(c.req.header('cf-connecting-ip') ?? 'local'))
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

app.use('*', async (c, next) => {
  const url = new URL(c.req.url)
  if (!import.meta.env.DEV && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    const moved = !!c.env.SITE && url.hostname !== c.env.SITE && !url.pathname.startsWith('/api/')
    if (moved || url.protocol === 'http:') {
      if (moved) url.host = c.env.SITE!
      url.protocol = 'https:'
      return c.redirect(url.href, 301)
    }
  }
  await next()
  if (!import.meta.env.DEV) {
    c.res.headers.set('content-security-policy', SAFE)
    c.res.headers.set('strict-transport-security', 'max-age=31536000')
  }
  c.res.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()')
  c.res.headers.set('x-content-type-options', 'nosniff')
  c.res.headers.set('referrer-policy', 'strict-origin-when-cross-origin')
  c.res.headers.set('x-frame-options', 'DENY')
})

const limit = (maxSize: number) => bodyLimit({ maxSize, onError: (c) => c.json({ error: 'size' }, 413) })
const small = limit(200_000)
const large = limit(1_600_000)

app.use('/api/*', (c, next) => (c.req.path === '/api/panel/photo' ? large : small)(c, next))

app.get('/', async (c) => c.html(await sitePage(c.env, new URL(c.req.url).origin), 200, { 'cache-control': 'no-cache' }))

app.get('/index.html', (c) => c.redirect('/', 301))
app.get('/panel.html', (c) => c.redirect('/panel', 301))

app.get('/panel', async (c) => {
  const res = await c.env.ASSETS.fetch(new URL('/panel', c.req.url))
  return c.html(await res.text(), 200, { 'cache-control': 'no-cache', 'x-robots-tag': 'noindex' })
})

app.get('/robots.txt', (c) => c.text(`User-agent: *\nDisallow: /api/\nAllow: /api/photo/\n\nSitemap: ${new URL(c.req.url).origin}/sitemap.xml\n`))

app.get('/sitemap.xml', (c) =>
  c.body(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${new URL(c.req.url).origin}/</loc></url></urlset>\n`, 200, { 'content-type': 'application/xml' }),
)

app.get('/api/photo/:id', async (c) => {
  const row = await c.env.DB.prepare('SELECT type, data FROM photos WHERE id = ?').bind(c.req.param('id')).first<{ type: string; data: ArrayBuffer }>()
  if (!row) return c.notFound()
  return c.body(new Uint8Array(row.data), 200, { 'content-type': row.type, 'cache-control': `public, max-age=${YEAR}, immutable` })
})

app.get('/api/busy', async (c) => c.json(await getBusy(c.env.DB, warsaw().day), 200, { 'cache-control': 'no-store' }))

app.post('/api/click', async (c) => {
  const b = await c.req.json<{ kind: string; source: string }>().catch(() => null)
  if (!b || !['visit', 'call', 'whatsapp', 'telegram'].includes(b.kind)) return c.json({ ok: false }, 400)
  if (getCookie(c, COOKIE) || BOT.test(c.req.header('user-agent') ?? '')) return c.json({ ok: true })
  const visit = b.kind === 'visit'
  if ((await allow(c.env.DB, (visit ? 'visit:' : 'click:') + (await who(c)), 30, 3600)) && (!visit || (await allow(c.env.DB, 'visits', 5000, 86_400)))) {
    await c.env.DB.prepare('INSERT INTO clicks (day, source, kind, count) VALUES (?, ?, ?, 1) ON CONFLICT (day, source, kind) DO UPDATE SET count = count + 1')
      .bind(warsaw().day, text(b.source, 30) || 'Сайт', b.kind)
      .run()
  }
  return c.json({ ok: true })
})

app.post('/api/order', async (c) => {
  const b = await c.req.json<OrderInput>().catch(() => null)
  if (!b) return c.json({ error: 'bad' }, 400)
  if (b.site) return c.json({ ok: true })
  const count = readItems(b)
  const phone = text(b.phone, 30)
  const address = text(b.address, 120)
  if (!count || !validPhone(phone) || !address || !isDay(String(b.day))) return c.json({ error: 'bad' }, 400)
  const { car, extras } = listOf(count)
  const now = warsaw()
  const settings = await getSettings(c.env.DB)
  const q = quote(settings.prices, count)
  const free = freeHours({ ...settings, busy: await getBusy(c.env.DB, now.day), day: b.day, minutes: q.minutes, now })
  if (!free.includes(b.hour)) return c.json({ error: 'busy' }, 409)
  const start = toMin(b.hour)
  if (!(await allow(c.env.DB, 'order:' + (await who(c)), 6, 3600)) || !(await allow(c.env.DB, 'orders', 80, 86_400))) return c.json({ error: 'limit' }, 429)
  const name = text(b.name, 40)
  const id = digits(phone)
  const open = await c.env.DB.prepare('SELECT count(*) AS n FROM orders WHERE phone = ? AND status = 0').bind(id).first<{ n: number }>()
  if ((open?.n ?? 0) >= 3) return c.json({ error: 'limit' }, 429)
  const row = await c.env.DB.prepare(
    'INSERT INTO orders (created, name, phone, car, extras, address, district, day, hour, minutes, sum, source, model, comment) ' +
      'SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?15, ?16 WHERE NOT EXISTS (SELECT 1 FROM orders WHERE status IN (0, 1) AND day = ?8 ' +
      'AND substr(hour, 1, 2) * 60 + substr(hour, 4, 2) < ?14 AND substr(hour, 1, 2) * 60 + substr(hour, 4, 2) + minutes > ?13) RETURNING *',
  )
    .bind(Date.now(), name, id, car, JSON.stringify(extras), address, DISTRICTS.includes(b.district) ? b.district : '', b.day, b.hour, q.minutes, q.sum, text(b.source, 30) || 'Сайт', start - GAP, start + q.minutes + GAP, car ? text(b.model, 60) : '', text(b.comment, 300))
    .first()
  if (!row) return c.json({ error: 'busy' }, 409)
  await c.env.DB.prepare("INSERT INTO clients (phone, name) VALUES (?1, ?2) ON CONFLICT (phone) DO UPDATE SET name = CASE WHEN name = '' THEN ?2 ELSE name END").bind(id, name).run()
  c.executionCtx.waitUntil(notifyOrder(c.env, readOrder(row)))
  return c.json({ ok: true, sum: q.sum })
})

app.post('/api/telegram', async (c) => {
  if (!c.env.TELEGRAM_TOKEN || !(await same(c.req.header('x-telegram-bot-api-secret-token') ?? '', await hookSecret(c.env)))) return c.json({ ok: false }, 403)
  await onUpdate(c.env, await c.req.json())
  return c.json({ ok: true })
})

app.use('/api/panel/*', async (c, next) => {
  if (c.req.method !== 'GET' && c.req.header('x-panel') !== '1') return c.json({ error: 'header' }, 403)
  const id = getCookie(c, COOKIE)
  const row = id ? await c.env.DB.prepare('SELECT expires FROM sessions WHERE id = ?').bind(await sha(id)).first<{ expires: number }>() : null
  if (!row || row.expires < Date.now()) return c.json({ error: 'login' }, 401)
  await next()
  c.res.headers.set('cache-control', 'no-store')
})

app.delete('/api/panel/sessions', async (c) => {
  await c.env.DB.prepare('DELETE FROM sessions').run()
  deleteCookie(c, COOKIE, { path: '/' })
  return c.json({ ok: true })
})

app.route('/api/panel', panel)

app.post('/api/login/code', async (c) => {
  if (c.req.header('x-panel') !== '1') return c.json({ error: 'header' }, 403)
  if (!(await getChats(c.env)).list.length) return c.json({ error: 'telegram' }, 409)
  if (!(await allow(c.env.DB, 'code:' + (await who(c)), 5, 3600)) || !(await allow(c.env.DB, 'codes', 10, 3600)) || !(await allow(c.env.DB, 'codes-day', 30, 86_400))) return c.json({ error: 'limit' }, 429)
  const value = code()
  const id = token()
  await setKv(c.env.DB, 'code:' + (await sha(id)), { hash: await sha(value + c.env.OWNER_KEY), expires: Date.now() + 600_000 })
  const ok = await send(c.env, `Код для входу в панель: <code>${value}</code>\n\nДіє 10 хвилин. Введи його там, де просив. Нікому його не пересилай.`)
  if (ok) setCookie(c, TRY, id, { httpOnly: true, secure: new URL(c.req.url).protocol === 'https:', sameSite: 'Strict', path: '/api/login', maxAge: 600 })
  return ok ? c.json({ ok: true }) : c.json({ error: 'telegram' }, 502)
})

app.post('/api/login', async (c) => {
  if (c.req.header('x-panel') !== '1') return c.json({ error: 'header' }, 403)
  const b = await c.req.json<{ code?: string; key?: string } | null>().catch(() => null)
  const key = text(b?.key, 200)
  const typed = text(b?.code, 40).replace(/\D/g, '')
  let ok = false
  if (key) {
    if (!(await allow(c.env.DB, 'key:' + (await who(c)), 8, 3600))) return c.json({ error: 'limit' }, 429)
    ok = !!c.env.OWNER_KEY && (await same(key, c.env.OWNER_KEY))
  } else if (typed) {
    const id = getCookie(c, TRY)
    if (!id) return c.json({ error: 'wrong' }, 401)
    const name = 'code:' + (await sha(id))
    const saved = await getKv<{ hash: string; expires: number } | null>(c.env.DB, name, null)
    if (!saved || saved.expires < Date.now()) return c.json({ error: 'old' }, 401)
    if (!(await allow(c.env.DB, name, 5, 600))) return c.json({ error: 'limit' }, 429)
    ok = await same(await sha(typed + c.env.OWNER_KEY), saved.hash)
    if (ok) {
      await dropKv(c.env.DB, name)
      deleteCookie(c, TRY, { path: '/api/login' })
    }
  }
  if (!ok) return c.json({ error: 'wrong' }, 401)
  const id = token()
  await c.env.DB.prepare('INSERT INTO sessions (id, expires) VALUES (?, ?)').bind(await sha(id), Date.now() + 180 * 86_400_000).run()
  setCookie(c, COOKIE, id, { httpOnly: true, secure: new URL(c.req.url).protocol === 'https:', sameSite: 'Lax', path: '/', maxAge: 180 * 86_400 })
  c.executionCtx.waitUntil(send(c.env, 'Виконано вхід у панель. Якщо це не ти, відкрий панель і натисни «Вийти на всіх пристроях».'))
  return c.json({ ok: true })
})

app.post('/api/logout', async (c) => {
  const id = getCookie(c, COOKIE)
  if (id) await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(await sha(id)).run()
  deleteCookie(c, COOKIE, { path: '/' })
  return c.json({ ok: true })
})

app.notFound((c) => (c.req.path.startsWith('/api/') ? c.json({ error: 'missing' }, 404) : c.html(lostPage, 404)))

app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'server' }, 500)
})

export default {
  fetch: app.fetch,
  scheduled: (_event: unknown, env: Env, ctx: ExecutionContext) => ctx.waitUntil(hourly(env)),
}
