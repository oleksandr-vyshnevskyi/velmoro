import { readFile } from 'node:fs/promises'

const base = process.argv[2] ?? 'http://localhost:5173'
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) throw new Error('Demo data is only for the local site')
const vars = await readFile(new URL('../.dev.vars', import.meta.url), 'utf8')
const key = vars.match(/^OWNER_KEY=(.+)$/m)[1].trim()

let cookie = ''
const send = async (method, path, body, type = 'application/json') => {
  const res = await fetch(base + '/api' + path, {
    method,
    headers: { 'x-panel': '1', cookie, 'content-type': type },
    body: type === 'application/json' ? JSON.stringify(body) : body,
  })
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`)
  cookie = res.headers.get('set-cookie')?.split(';')[0] ?? cookie
  return res.json()
}
const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)

await send('POST', '/login', { key })

const names = ['Fotel kierowcy', 'Dywaniki i podłoga', 'Tylna kanapa', 'Bagażnik', 'Deska i plastiki']
for (let i = names.length; i >= 1; i--) {
  const [before, after] = await Promise.all(['before', 'after'].map(async (s) => send('POST', '/panel/photo', await readFile(new URL(`../demo/${i}-${s}.jpg`, import.meta.url)), 'image/jpeg')))
  await send('POST', '/panel/works', { name: names[i - 1], before: before.id, after: after.id })
}

const reviews = [
  ['Klient 3', 's', 'WhatsApp', 'Przykład długiej opinii. Klient opisuje, skąd wziął numer, jak szybko dostał odpowiedź i gdzie stało auto. Potem pisze, co było najtrudniejsze do sprzątnięcia, ile to trwało i jak wyglądały fotele. Na koniec dodaje, czy zamówi jeszcze raz.'],
  ['Klient 2', 'm', 'Google', 'Przykład zwykłej opinii. Dwa albo trzy zdania o tym, jak wyglądało auto przed sprzątaniem i co się zmieniło.'],
  ['Klient 1', 'l', 'Google', 'Przykład krótkiej opinii.'],
]
for (const [name, car, source, text] of reviews) await send('POST', '/panel/reviews', { name, car, source, text })

const orders = [
  { phone: '500000001', name: 'Марта', car: 'l', extras: ['hair'], address: 'ul. Puławska 120', day: day(-50), hour: '15:00', source: 'Telegram' },
  { phone: '500000004', name: 'Anna', car: 'm', extras: ['sand'], address: 'ul. Kasprowicza 40', day: day(-4), hour: '12:00', source: 'Google' },
  { phone: '500000003', name: 'Олег', car: 's', extras: ['seat'], address: 'al. KEN 50', day: day(3), hour: '10:00', source: 'OLX' },
]
for (const [i, o] of orders.entries()) {
  const saved = await send('POST', '/panel/orders', o)
  if (i < 2) await send('PATCH', '/panel/orders/' + saved.id, { status: 2 })
}
await send('PATCH', '/panel/clients/48500000001', { allowed: true })

console.log('Готово. Сайт: ' + base + '  Панель: ' + base + '/panel')
