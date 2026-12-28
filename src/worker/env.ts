import type { D1Database, Fetcher } from '@cloudflare/workers-types'

export type Env = {
  DB: D1Database
  ASSETS: Fetcher
  OWNER_KEY: string
  TELEGRAM_TOKEN?: string
  SITE?: string
}
