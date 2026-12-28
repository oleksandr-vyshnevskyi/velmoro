import { addDays, digits, showPhone, warsaw, whatsappLink } from '../shared/logic'
import type { Order } from '../shared/types'
import { carUa, dateUa, durationUa, orderUa, REMIND } from '../shared/ukrainian'
import { same, sha, token } from './crypto'
import { dropKv, getKv, readOrder, setKv } from './db'
import type { Env } from './env'

type Button = { text: string; url: string }
type Chats = { list: number[]; origin: string }

const NONE: Chats = { list: [], origin: '' }

export const api = async <T>(env: Env, method: string, body: unknown): Promise<T | null> => {
  if (!env.TELEGRAM_TOKEN) return null
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    })
    const data = (await res.json()) as { ok: boolean; result: T }
    return data.ok ? data.result : null
  } catch {
    return null
  }
}

export const getChats = async (env: Env) => {
  const chats = await getKv<Chats>(env.DB, 'telegram', NONE)
  return env.SITE && chats.origin ? { ...chats, origin: 'https://' + env.SITE } : chats
}
export const hookSecret = (env: Env) => sha(env.TELEGRAM_TOKEN + ':hook')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const send = async (env: Env, text: string, buttons: Button[] = []) => {
  const { list } = await getChats(env)
  if (!list.length) return false
  const usable = buttons.filter((b) => b.url.startsWith('https://'))
  const sent = await Promise.all(
    list.map((chat_id) =>
      api(env, 'sendMessage', {
        chat_id,
        text,
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        reply_markup: usable.length ? { inline_keyboard: [usable] } : undefined,
      }),
    ),
  )
  return sent.some(Boolean)
}

const orderText = (o: Order) =>
  [
    `<b>Нова заявка, ${o.sum} zł</b>`,
    '',
    esc(orderUa(o)),
    `${dateUa(o.day)}, ${o.hour}`,
    esc([o.address, o.district].filter(Boolean).join(', ')),
    [esc(o.name), showPhone(o.phone)].filter(Boolean).join(', '),
    'Робота ' + durationUa(o.minutes),
    ...(o.comment ? ['Коментар: ' + esc(o.comment)] : []),
    '',
    'Прийшла з: ' + esc(o.source || 'Сайт'),
  ].join('\n')

export const notifyOrder = async (env: Env, o: Order) => {
  const { origin } = await getChats(env)
  const ok = await send(env, orderText(o), [
    { text: 'WhatsApp', url: whatsappLink(o.phone) },
    { text: 'Відкрити в панелі', url: origin + '/panel?o=' + o.id },
  ])
  if (ok) await env.DB.prepare('UPDATE orders SET notified = 1 WHERE id = ?').bind(o.id).run()
  return ok
}

export const connect = async (env: Env, origin: string) => {
  const me = await api<{ username: string }>(env, 'getMe', {})
  if (!me) return null
  const hook = await api<boolean>(env, 'setWebhook', { url: origin + '/api/telegram', secret_token: await hookSecret(env), allowed_updates: ['message'] })
  if (!hook) return null
  await setKv(env.DB, 'telegram', { ...(await getChats(env)), origin })
  const key = token().slice(0, 40)
  await setKv(env.DB, 'start', { hash: await sha(key), expires: Date.now() + 3_600_000 })
  return `https://t.me/${me.username}?start=${key}`
}

export const onUpdate = async (env: Env, update: { message?: { text?: string; chat: { id: number; type: string } } }) => {
  const msg = update.message
  if (!msg || msg.chat.type !== 'private') return
  const chats = await getChats(env)
  const say = (text: string) => api(env, 'sendMessage', { chat_id: msg.chat.id, text })
  if (chats.list.includes(msg.chat.id)) {
    await say('Усі заявки в панелі: ' + chats.origin + '/panel')
    return
  }
  const key = /^\/start (\w{40})$/.exec(msg.text ?? '')?.[1]
  const saved = key ? await getKv<{ hash: string; expires: number } | null>(env.DB, 'start', null) : null
  if (!key || !saved || saved.expires < Date.now() || !(await same(await sha(key), saved.hash))) return
  if (chats.list.length >= 3) {
    await say('Уже підключено три телефони. Спочатку відключи зайві в панелі.')
    return
  }
  await dropKv(env.DB, 'start')
  if (chats.list.length) await send(env, 'До заявок підключено ще один телефон. Якщо це не ти, відкрий у панелі «Контакти» і натисни «Відключити».')
  await setKv(env.DB, 'telegram', { ...chats, list: [...chats.list, msg.chat.id] })
  await say('Готово. Сюди приходитимуть заявки з сайту.\n\nПанель: ' + chats.origin + '/panel')
}

const planTomorrow = async (env: Env, day: string) => {
  const next = addDays(day, 1)
  const { results } = await env.DB.prepare('SELECT * FROM orders WHERE status = 1 AND day = ? ORDER BY hour').bind(next).all()
  if (!results.length) return
  const { origin } = await getChats(env)
  const rows = results.map(readOrder).map((o) =>
    [`${o.hour}, ${esc(o.address)}, ${esc(orderUa(o))}, ${o.sum} zł`, [esc(o.name), showPhone(o.phone)].filter(Boolean).join(', '), esc(o.comment), esc(o.note)].filter(Boolean).join('\n'),
  )
  await send(env, `<b>Завтра, ${dateUa(next)}</b>\n\n${rows.join('\n\n')}`, [{ text: 'Відкрити панель', url: origin + '/panel' }])
}

const remindClients = async (env: Env, day: string) => {
  const { results } = await env.DB.prepare(
    `SELECT c.phone, c.name, max(o.day) AS last, o.car, o.district, o.address FROM clients c JOIN orders o ON o.phone = c.phone AND o.status = 2
     WHERE c.allowed = 1 AND NOT EXISTS (SELECT 1 FROM orders n WHERE n.phone = c.phone AND n.status IN (0, 1))
     GROUP BY c.phone HAVING last <= ? AND c.reminded < unixepoch(last) * 1000 ORDER BY last LIMIT 5`,
  )
    .bind(addDays(day, -45))
    .all<{ phone: string; name: string; last: string; car: Order['car']; district: string; address: string }>()
  for (const c of results) {
    const ok = await send(
      env,
      `<b>Час нагадати про себе</b>\n\n${esc([c.name || showPhone(c.phone), carUa(c.car), c.district || c.address].filter(Boolean).join(', '))}. Останнє прибирання ${dateUa(c.last)}.`,
      [{ text: 'Написати у WhatsApp', url: whatsappLink(digits(c.phone), REMIND) }],
    )
    if (ok) await env.DB.prepare('UPDATE clients SET reminded = ? WHERE phone = ?').bind(Date.now(), c.phone).run()
  }
}

export const hourly = async (env: Env) => {
  const { day, minutes } = warsaw()
  const hour = Math.floor(minutes / 60)
  const { results } = await env.DB.prepare('SELECT * FROM orders WHERE notified = 0 AND status = 0 AND created > ? ORDER BY id LIMIT 5')
    .bind(Date.now() - 172_800_000)
    .all()
  for (const row of results) await notifyOrder(env, readOrder(row))
  if (hour === 10) await remindClients(env, day)
  if (hour === 18) await planTomorrow(env, day)
  if (hour === 3) {
    const now = Date.now()
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
      env.DB.prepare('DELETE FROM limits WHERE expires < ?').bind(now),
      env.DB.prepare("DELETE FROM kv WHERE (key LIKE 'code%' OR key = 'start') AND json_extract(value, '$.expires') < ?").bind(now),
      env.DB.prepare('DELETE FROM works WHERE deleted > 0 AND deleted < ?').bind(now - 86_400_000),
      env.DB.prepare('DELETE FROM reviews WHERE deleted > 0 AND deleted < ?').bind(now - 86_400_000),
      env.DB.prepare('DELETE FROM photos WHERE created < ? AND id NOT IN (SELECT before_id FROM works UNION SELECT after_id FROM works)').bind(now - 86_400_000),
    ])
  }
}
