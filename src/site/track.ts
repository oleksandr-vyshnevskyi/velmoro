const NAMES: Record<string, string> = {
  google: 'Google',
  'google-ads': 'Google Ads',
  gads: 'Google Ads',
  facebook: 'Facebook',
  fb: 'Facebook',
  instagram: 'Instagram',
  ig: 'Instagram',
  telegram: 'Telegram',
  tg: 'Telegram',
  olx: 'OLX',
  fixly: 'Fixly',
  viber: 'Viber',
}

const HOSTS: [RegExp, string][] = [
  [/(^|\.)google\./, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)(facebook|fb)\.com$/, 'Facebook'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)(t\.me|telegram\.org)$/, 'Telegram'],
  [/(^|\.)olx\.pl$/, 'OLX'],
  [/(^|\.)fixly\.pl$/, 'Fixly'],
]

const label = (raw: string) => NAMES[raw.toLowerCase()] ?? raw.replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 30)

const detect = () => {
  const q = new URLSearchParams(location.search)
  if (['gclid', 'gbraid', 'wbraid', 'gad_source'].some((k) => q.has(k))) return 'Google Ads'
  if (q.has('msclkid')) return 'Microsoft Ads'
  const tag = q.get('z') || q.get('utm_source')
  if (tag) return label(tag)
  if (q.has('fbclid')) return 'Facebook'
  try {
    const host = new URL(document.referrer).hostname
    if (host !== location.hostname) return HOSTS.find(([re]) => re.test(host))?.[1] ?? label(host.replace(/^www\./, ''))
  } catch {
    return ''
  }
  return ''
}

export const source = () => {
  try {
    const saved = sessionStorage.getItem('source')
    if (saved !== null) return saved
    const found = detect()
    sessionStorage.setItem('source', found)
    return found
  } catch {
    return detect()
  }
}

const report = (kind: 'visit' | 'call' | 'whatsapp' | 'telegram') => {
  const body = new Blob([JSON.stringify({ kind, source: source() })], { type: 'application/json' })
  if (!navigator.sendBeacon?.('/api/click', body)) void fetch('/api/click', { method: 'POST', body, keepalive: true }).catch(() => {})
}

export const click = (kind: 'call' | 'whatsapp' | 'telegram') => report(kind)

const count = () => {
  try {
    if (sessionStorage.getItem('visit')) return
    sessionStorage.setItem('visit', '1')
  } catch {
    return
  }
  report('visit')
}

export const visit = () => {
  if (navigator.webdriver) return
  if ((document as Document & { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', count, { once: true })
  else count()
}
