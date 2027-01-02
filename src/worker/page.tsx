import { renderToString } from 'react-dom/server'
import { CARS, EMAIL, FURNITURE } from '../shared/catalog'
import { digits, warsaw } from '../shared/logic'
import { capital, hoursText } from '../shared/polish'
import type { Site } from '../shared/types'
import { App } from '../site/App'
import { getKv, getSite, setKv } from './db'
import type { Env } from './env'

const TITLE = 'Sprzątanie wnętrza auta z dojazdem, Warszawa | Velmoro Clean'
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')

const head = (site: Site, origin: string) => {
  const low = Math.min(...CARS.map((c) => site.prices[c.id].price))
  const high = Math.max(...CARS.map((c) => site.prices[c.id].price))
  const text = `Mobilne czyszczenie wnętrza samochodu pod Twoim domem w całej Warszawie: odkurzanie, elementy plastikowe i szyby od środka. Od ${low} zł, dojazd 0 zł. ${capital(hoursText(site.days))}.`
  const data = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: 'Velmoro Clean',
    description: text,
    url: origin + '/',
    logo: origin + '/icons/icon-512.png',
    image: origin + '/og.jpg',
    telephone: '+' + digits(site.contacts.phone),
    email: EMAIL,
    priceRange: `${low}–${high} zł`,
    areaServed: { '@type': 'City', name: 'Warszawa' },
    address: { '@type': 'PostalAddress', addressLocality: 'Warszawa', addressCountry: 'PL' },
    openingHoursSpecification: site.days.flatMap((d, i) => (d.on ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[i], opens: d.a, closes: d.b }] : [])),
    makesOffer: [...CARS, ...FURNITURE].map((c) => ({
      '@type': 'Offer',
      price: site.prices[c.id].price,
      priceCurrency: 'PLN',
      itemOffered: { '@type': 'Service', name: ('x1' in c ? 'Czyszczenie wnętrza samochodu: ' : 'Czyszczenie: ') + c.pl },
    })),
  }
  return [
    `<title>${TITLE}</title>`,
    `<meta name="description" content="${attr(text)}">`,
    `<link rel="canonical" href="${origin}/">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="pl_PL">',
    '<meta property="og:site_name" content="Velmoro Clean">',
    `<meta property="og:title" content="${TITLE}">`,
    `<meta property="og:description" content="${attr(text)}">`,
    `<meta property="og:url" content="${origin}/">`,
    `<meta property="og:image" content="${origin}/og.jpg">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<script type="application/ld+json">${json(data)}</script>`,
  ].join('\n')
}

export const lostPage = `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Nie ma takiej strony | Velmoro Clean</title>
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<style>
body{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:24px;min-height:100vh;min-height:100svh;margin:0;padding:24px clamp(24px,8vw,120px);box-sizing:border-box;font:18px/1.5 system-ui,sans-serif;color:#fff;background:#1e2225}
h1{margin:0;font-size:clamp(36px,6vw,72px);line-height:1}
p{margin:0}
a{padding:16px 28px;border-radius:8px;background:#007a83;color:#fff;font-weight:700;text-decoration:none;box-shadow:0 5px 0 #004f56}
a:hover{background:#006a72}
a:focus-visible{outline:3px solid #fff;outline-offset:3px}
</style>
</head>
<body>
<h1>Nie ma takiej strony</h1>
<p>Cenę i wolne godziny znajdziesz na stronie głównej.</p>
<a href="/">Przejdź na stronę główną</a>
</body>
</html>`

type Page = { key: string; html: string }

export const sitePage = async (env: Env, origin: string) => {
  const key = [__BUILD__, warsaw().day, origin].join('|')
  if (!import.meta.env.DEV) {
    const saved = await getKv<Page | null>(env.DB, 'page', null)
    if (saved?.key === key) return saved.html
  }
  const [site, shell] = await Promise.all([getSite(env.DB), env.ASSETS.fetch(origin + '/').then((r) => r.text())])
  const html = shell
    .replace('<!--head-->', () => head(site, origin))
    .replace('<!--app-->', () => renderToString(<App site={site} />))
    .replace('<!--data-->', () => `<script id="site" type="application/json">${json(site)}</script>`)
  await setKv(env.DB, 'page', { key, html })
  return html
}
