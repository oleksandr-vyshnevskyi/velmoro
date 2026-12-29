export type CarId = 's' | 'm' | 'l' | 'xl'
export type ExtraId = 'hair' | 'sand' | 'seat' | 'pram' | 'sofa' | 'corner' | 'bed' | 'double'
export type PriceId = CarId | ExtraId

export type Count = Partial<Record<PriceId, number>>
export type Prices = Record<PriceId, { price: number; min: number }>
export type Day = { on: boolean; a: string; b: string }
export type Rest = { on: boolean; back: string }
export type Off = { closed: string[]; open: string[] }
export type Contacts = { phone: string; whatsapp: string; telegram: string; google: string }
export type Faq = { q: string; a: string }

export type Settings = {
  prices: Prices
  days: Day[]
  rest: Rest
  off: Off
  contacts: Contacts
  faq: Faq[]
}

export type SiteWork = { id: number; name: string; before: string; after: string }
export type SiteReview = { id: number; name: string; text: string; source: string; car: string }

export type Site = Settings & {
  works: SiteWork[]
  reviews: SiteReview[]
  today: string
}

export type Busy = { day: string; from: number; to: number }

export type OrderInput = {
  car: string
  extras: string[]
  address: string
  district: string
  day: string
  hour: string
  name: string
  phone: string
  model: string
  comment: string
  source: string
  site: string
}

export type Order = {
  id: number
  created: number
  status: number
  name: string
  phone: string
  car: CarId | ''
  extras: PriceId[]
  address: string
  district: string
  day: string
  hour: string
  minutes: number
  sum: number
  source: string
  note: string
  model: string
  comment: string
}

export type Client = {
  phone: string
  name: string
  allowed: boolean
  reminded: number
  car: CarId | ''
  place: string
  visits: { day: string; sum: number }[]
}

export type Work = { id: number; name: string; hidden: boolean; before: string; after: string }
export type Review = SiteReview & { hidden: boolean }
export type Source = { source: string; orders: number; done: number; sum: number; visits: number; calls: number; chats: number }

export type PanelData = {
  settings: Settings
  orders: Order[]
  clients: Client[]
  works: Work[]
  reviews: Review[]
  sources: Source[]
  telegram: boolean
  now: { day: string; hour: number }
}
