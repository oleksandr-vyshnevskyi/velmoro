import type { CarId, ExtraId, Settings } from './types'

export type Car = {
  id: CarId
  pl: string
  ua: string
  short: string
  x1: number
  x2: number
  y: number
  r: number
  d: string
}

export const CARS: Car[] = [
  { id: 's', pl: 'Małe auto', ua: 'Мале авто', short: 'Małe auto', x1: 24, x2: 89, y: 51, r: 9, d: 'M6 52C4 52 4 49 4 46V37C4 33 5 31 7 28L13 19C15 16 18 15 22 15H52C59 15 64 17 69 21L82 31L101 35C108 36.5 111 40 111 45V49C111 51 110 52 108 52Z M13 31L18.5 21.5C19.3 20 20.5 19.5 22 19.5H39V31Z M43 19.5H52C57 19.5 61 21 64.5 23.7L73.5 31H43Z M100 38.5L106 39.8C107.5 40.2 108 41.5 108 43H103C101 43 100 41 100 38.5Z' },
  { id: 'm', pl: 'Sedan lub kombi', ua: 'Седан або комбі', short: 'Sedan', x1: 30, x2: 117, y: 50.5, r: 9.5, d: 'M7 52C5 52 4 50.5 4 48V38C4 34.5 6 33 9 32.5L27 31L41 21.5C45 18.8 49 18 54 18H73C80 18 85 19.5 90 23L103 32L129 35.5C138 37 144 40 144 46V49C144 51 143 52 141 52Z M35 32L44.5 25C47.5 23 50 22.3 54 22.3H64V32Z M68 22.3H73C79 22.3 83 23.4 87 26.2L95 32H68Z M132 39.5L138 41.2C139.8 42 140.5 43.2 140.5 44.5H136C133.5 44.5 132 42.5 132 39.5Z' },
  { id: 'l', pl: 'SUV', ua: 'SUV', short: 'SUV', x1: 30, x2: 114, y: 49, r: 11, d: 'M7 50C5 50 4 49 4 46V31C4 28 5 26 6.5 23L13 12.5C14.5 10 17 9 20 9H77C83 9 87 10.5 91 14L105 27L130 30C138 31 142 34 142 40V47C142 49 141 50 139 50Z M24 9L27 5H72L76 9H73L70.5 7H28.5L27 9Z M13 26.5L19 16C19.8 14.5 21 14 22.5 14H35V26.5Z M39 14H60V26.5H39Z M64 14H77C81 14 84 15 87 17.8L96.5 26.5H64Z M130 33.5L135.5 34.4C137.8 35 138.7 36.7 138.7 39H134C131.3 39 130 37 130 33.5Z' },
  { id: 'xl', pl: 'Bus / auto 7-miejscowe', ua: 'Бус або 7 місць', short: 'Bus', x1: 32, x2: 125, y: 50, r: 10, d: 'M7 52C5 52 4 51 4 48V10C4 5.5 6.5 3 11 3H96C104 3 109 5 114 10L130 27L145 32C150 34 152 37 152 42V48C152 51 151 52 149 52Z M10 24V12C10 9.5 11.5 8.5 13.5 8.5H38V24Z M42 8.5H70V24H42Z M74 8.5H95C101 8.5 105 10 109 14L118.5 24H74Z M140 34L144.5 35.8C147.5 37 148.5 38.8 148.5 41H144C141.3 41 140 38.5 140 34Z' },
]

export type Extra = { id: ExtraId; pl: string; ua: string; short?: string; size?: string; d?: string; inCar?: boolean }

const SOFA = 'M22 26C22 20 26 16 32 16H118C124 16 128 20 128 26V32H116V29H34V32H22Z M12 32C12 27.5 15 25 18.5 25C22 25 25 27.5 25 32V38H125V32C125 27.5 128 25 131.5 25C135 25 138 27.5 138 32V50H132V56H124V50H26V56H18V50H12Z'
const BED = 'M12 30L34 16H128L146 30Z M10 33H148V48C148 50.5 146 52 144 52H14C12 52 10 50.5 10 48Z M18 39V42H140V39Z'

export const EXTRAS: Extra[] = [
  { id: 'hair', pl: 'Sierść w aucie', ua: 'Шерсть тварин', inCar: true },
  { id: 'sand', pl: 'Dużo piasku w aucie', ua: 'Багато піску і крихт', inCar: true },
  { id: 'sofa', pl: 'Kanapa, 2–3 miejsca', ua: 'Диван, 2–3 місця', short: 'Kanapa', d: SOFA },
  { id: 'corner', pl: 'Kanapa narożna', ua: 'Кутовий диван', short: 'Kanapa narożna', size: 'do 5 miejsc', d: SOFA },
  { id: 'bed', pl: 'Materac do 100 cm', ua: 'Матрац до 100 см', short: 'Materac', d: BED },
  { id: 'double', pl: 'Materac do 180 cm', ua: 'Матрац до 180 см', short: 'Materac', d: BED },
  { id: 'seat', pl: 'Fotelik dziecięcy', ua: 'Дитяче крісло', short: 'Fotelik', d: 'M36 8C36 5 38 3 41 3H61C64 3 66 5 66 8V30H36Z M30 14H33V33H69V14H72C76 14 78 17 78 20V46C78 52 74 56 68 56H34C28 56 24 52 24 46V20C24 17 26 14 30 14Z' },
  { id: 'pram', pl: 'Wózek dziecięcy', ua: 'Дитячий візок', short: 'Wózek', d: 'M52 24H98C98 36 88 42 78 42H66C54 42 46 34 46 24Z M46 21C46 9 56 3 68 3V21Z M96 24L108 9H118V13H110L100 26Z M58 42L52 48H56L62 42Z M82 42L88 48H92L86 42Z M54 46A6.5 6.5 0 1 1 53.9 46Z M90 46A6.5 6.5 0 1 1 89.9 46Z' },
]

export const EMAIL = 'kontakt@velmoroclean.pl'

export const ITEMS: (Car | Extra)[] = [...CARS, ...EXTRAS]

export const WORK_NAMES = [
  { pl: 'Fotel kierowcy', ua: 'Крісло водія' },
  { pl: 'Tylna kanapa', ua: 'Заднє сидіння' },
  { pl: 'Dywaniki i podłoga', ua: 'Килимки і підлога' },
  { pl: 'Bagażnik', ua: 'Багажник' },
  { pl: 'Deska i plastiki', ua: 'Панель і пластик' },
  { pl: 'Kanapa', ua: 'Диван' },
  { pl: 'Materac', ua: 'Матрац' },
  { pl: 'Fotelik dziecięcy', ua: 'Дитяче крісло' },
]

export const REVIEW_SOURCES = [
  { id: 'Google', pl: 'z Google' },
  { id: 'WhatsApp', pl: 'z WhatsApp' },
  { id: 'Telegram', pl: 'z Telegrama' },
  { id: 'OLX', pl: 'z OLX' },
]

const DISTRICT_TO: Record<string, string> = {
  Bemowo: 'na Bemowo',
  Białołęka: 'na Białołękę',
  Bielany: 'na Bielany',
  Mokotów: 'na Mokotów',
  Ochota: 'na Ochotę',
  'Praga-Południe': 'na Pragę-Południe',
  'Praga-Północ': 'na Pragę-Północ',
  Rembertów: 'do Rembertowa',
  Śródmieście: 'do Śródmieścia',
  Targówek: 'na Targówek',
  Ursus: 'do Ursusa',
  Ursynów: 'na Ursynów',
  Wawer: 'do Wawra',
  Wesoła: 'do Wesołej',
  Wilanów: 'do Wilanowa',
  Włochy: 'do Włoch',
  Wola: 'na Wolę',
  Żoliborz: 'na Żoliborz',
}

export const DISTRICTS = Object.keys(DISTRICT_TO)
export const districtYes = (name: string) => (DISTRICT_TO[name] ? `Tak, dojeżdżam ${DISTRICT_TO[name]}. Dojazd 0 zł.` : '')

export const DEFAULTS: Settings = {
  prices: {
    s: { price: 190, min: 60 },
    m: { price: 220, min: 60 },
    l: { price: 250, min: 75 },
    xl: { price: 290, min: 90 },
    hair: { price: 40, min: 20 },
    sand: { price: 30, min: 15 },
    seat: { price: 70, min: 20 },
    pram: { price: 70, min: 20 },
    sofa: { price: 90, min: 30 },
    corner: { price: 130, min: 45 },
    bed: { price: 70, min: 20 },
    double: { price: 100, min: 30 },
  },
  days: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ on: i < 6, a: '08:00', b: '20:00' })),
  rest: { on: false, back: '' },
  off: { closed: [], open: [] },
  contacts: { phone: '+48 510 094 180', whatsapp: '+48 510 094 180', telegram: '', google: '' },
  faq: [
    { q: 'Czy pierzesz tapicerkę?', a: 'Nie. Wykonuję lekkie, suche czyszczenie. Nie wykonuję prania ekstrakcyjnego tapicerki, kanap ani materacy. Tapicerka nie będzie mokra. Głębokich plam i trudnych zapachów nie usuwam.' },
    { q: 'Ile kosztuje czyszczenie kanapy i materaca?', a: 'Cena zależy od rozmiaru i widzisz ją przy zamówieniu. Mebel jest większy? Wyślij zdjęcie na WhatsApp. Cenę potwierdzam wiadomością przed przyjazdem.' },
    { q: 'Czy potrzebny jest prąd albo woda?', a: 'Nie. Wszystko mam ze sobą.' },
    { q: 'Czy przyjedziesz do garażu podziemnego?', a: 'Tak. Wpuść mnie do garażu i zostaw miejsce, żeby otworzyć drzwi auta.' },
    { q: 'Czy sprzątasz zimą?', a: 'Tak, cały rok. Fotele zostają suche.' },
    { q: 'Czy cena może się zmienić?', a: 'Tylko jeśli auto jest inne niż w zamówieniu. Powiem o tym, zanim zacznę.' },
    { q: 'Czy usuniesz plamy z foteli?', a: 'Starych plam nie. Nie masz pewności? Wyślij zdjęcie na WhatsApp albo Telegram.' },
    { q: 'W jakim języku się dogadamy?', a: 'Po polsku, ukraińsku i rosyjsku.' },
  ],
}

export const carById = (id: string) => CARS.find((c) => c.id === id)
export const FURNITURE = EXTRAS.filter((e) => !e.inCar)
export const reviewItem = (id: string) => [...CARS, ...FURNITURE].find((e) => e.id === id)
