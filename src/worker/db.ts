import type { D1Database } from '@cloudflare/workers-types'
import { DEFAULTS } from '../shared/catalog'
import { warsaw } from '../shared/logic'
import type { Busy, Order, Settings, Site, SiteReview } from '../shared/types'

export const getKv = async <T>(db: D1Database, key: string, fallback: T): Promise<T> => {
  const row = await db.prepare('SELECT value FROM kv WHERE key = ?').bind(key).first<{ value: string }>()
  return row ? (JSON.parse(row.value) as T) : fallback
}

export const setKv = (db: D1Database, key: string, value: unknown) =>
  db.prepare('INSERT INTO kv (key, value) VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET value = ?2').bind(key, JSON.stringify(value)).run()

export const getSettings = async (db: D1Database): Promise<Settings> => {
  const saved = await getKv<Partial<Settings>>(db, 'settings', {})
  return {
    ...DEFAULTS,
    ...saved,
    prices: { ...DEFAULTS.prices, ...saved.prices },
    contacts: { ...DEFAULTS.contacts, ...saved.contacts },
  }
}

type WorkRow = { id: number; name: string; before_id: string; after_id: string }

export const getSite = async (db: D1Database): Promise<Site> => {
  const [settings, works, reviews] = await Promise.all([
    getSettings(db),
    db.prepare('SELECT id, name, before_id, after_id FROM works WHERE hidden = 0 AND deleted = 0 ORDER BY pos DESC').all<WorkRow>(),
    db.prepare('SELECT id, name, text, source, car FROM reviews WHERE hidden = 0 AND deleted = 0 ORDER BY id DESC').all<SiteReview>(),
  ])
  return {
    ...settings,
    works: works.results.map((w) => ({ id: w.id, name: w.name, before: '/api/photo/' + w.before_id, after: '/api/photo/' + w.after_id })),
    reviews: reviews.results,
    today: warsaw().day,
  }
}

export const getBusy = async (db: D1Database, from: string, except = 0): Promise<Busy[]> => {
  const { results } = await db
    .prepare('SELECT day, hour, minutes FROM orders WHERE status IN (0, 1) AND day >= ? AND id != ?')
    .bind(from, except)
    .all<{ day: string; hour: string; minutes: number }>()
  return results.map((o) => {
    const start = Number(o.hour.slice(0, 2)) * 60 + Number(o.hour.slice(3, 5))
    return { day: o.day, from: start, to: start + o.minutes }
  })
}

export const readOrder = (row: Record<string, unknown>) => ({ ...row, extras: JSON.parse(String(row.extras)) }) as Order

export const allow = async (db: D1Database, key: string, max: number, seconds: number) => {
  const now = Date.now()
  const row = await db
    .prepare(
      'INSERT INTO limits (key, count, expires) VALUES (?1, 1, ?2) ON CONFLICT (key) DO UPDATE SET count = CASE WHEN expires < ?3 THEN 1 ELSE count + 1 END, expires = CASE WHEN expires < ?3 THEN ?2 ELSE expires END WHERE expires < ?3 OR count < ?4 RETURNING count',
    )
    .bind(key, now + seconds * 1000, now, max)
    .first<{ count: number }>()
  return !!row
}

export const dropKv = (db: D1Database, key: string) => db.prepare('DELETE FROM kv WHERE key = ?').bind(key).run()

export const touchSite = (db: D1Database) => db.prepare("DELETE FROM kv WHERE key = 'page'").run()
