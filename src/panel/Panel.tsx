import { useCallback, useEffect, useRef, useState } from 'react'
import { resting } from '../shared/logic'
import type { PanelData } from '../shared/types'
import { ApiError, call } from './api'
import { Clients } from './Clients'
import { Login } from './Login'
import { Actions, Contacts, FaqEditor, More, Prices, Schedule, Sources } from './Settings'
import { NewOrder, OrderCard, Orders } from './Orders'
import { Reviews, Works } from './Content'

export type Screen = 'orders' | 'order' | 'new' | 'clients' | 'prices' | 'works' | 'more' | 'off' | 'contacts' | 'reviews' | 'faq' | 'sources'

export type Ctx = {
  data: PanelData
  go: (screen: Screen, id?: number) => void
  reload: () => Promise<void>
  say: (text: string, undo?: () => Promise<unknown>) => void
  act: (fn: () => Promise<unknown>, text?: string, undo?: () => Promise<unknown>) => Promise<boolean>
}

const TITLES: Record<Screen, string> = {
  orders: 'Заявки',
  order: 'Заявка',
  new: 'Нова заявка',
  clients: 'Клієнти',
  prices: 'Ціни',
  works: 'До і після',
  more: 'Ще',
  off: 'Графік',
  contacts: 'Контакти',
  reviews: 'Відгуки',
  faq: 'Питання',
  sources: 'Звідки клієнти',
}

const TABS: [Screen, string, string][] = [
  ['orders', 'Заявки', 'M4 5H20V19H4Z M4 13H9L10.5 16H13.5L15 13H20'],
  ['clients', 'Клієнти', 'M9 11A3.5 3.5 0 1 0 9 4A3.5 3.5 0 0 0 9 11Z M2.5 20C2.5 16 5 14 9 14S15.5 16 15.5 20 M16 4.5A3.5 3.5 0 0 1 16 11 M18 14.5C20.5 15.3 21.5 17.3 21.5 20'],
  ['prices', 'Ціни', 'M12 3H20V11L11 20L3 12Z M16 7.5V7.4'],
  ['works', 'Фото', 'M3 7H8L9.5 5H14.5L16 7H21V19H3Z M12 16A3.5 3.5 0 1 0 12 9A3.5 3.5 0 0 0 12 16Z'],
  ['more', 'Ще', 'M4 7H20 M4 12H20 M4 17H20'],
]

const SIDE: [Screen, string, string][] = [
  ['off', 'Графік', 'M4 6H20V20H4Z M4 10H20 M8 3V7 M16 3V7'],
  ['contacts', 'Контакти', 'M5 4H9L11 9L8.5 10.5C9.5 13 11 14.5 13.5 15.5L15 13L20 15V19C20 20 19 21 18 21C10 20.5 3.5 14 3 6C3 5 4 4 5 4Z'],
  ['reviews', 'Відгуки', 'M4 5H20V16H11L7 20V16H4Z'],
  ['faq', 'Питання', 'M12 21A9 9 0 1 0 12 3A9 9 0 0 0 12 21Z M9.5 9.5C9.5 6.5 14.5 6.5 14.5 9.5C14.5 11.5 12 11.5 12 13.5 M12 16.8V16.9'],
  ['sources', 'Звідки клієнти', 'M4 20V11 M10 20V4 M16 20V14 M21 20H3'],
]

const rootOf = (s: Screen): Screen => (['off', 'contacts', 'reviews', 'faq', 'sources'].includes(s) ? 'more' : s === 'order' || s === 'new' ? 'orders' : s)

const fromUrl = () => {
  const id = Number(new URLSearchParams(location.search).get('o'))
  return id ? { screen: 'order' as Screen, id } : { screen: 'orders' as Screen, id: 0 }
}

export const Panel = () => {
  const [state, setState] = useState<'load' | 'login' | 'ready' | 'offline'>('load')
  const [data, setData] = useState<PanelData | null>(null)
  const [view, setView] = useState(fromUrl)
  const [toast, setToast] = useState<{ text: string; bad?: boolean; undo?: () => Promise<unknown> } | null>(null)
  const timer = useRef(0)

  const say = useCallback((text: string, undo?: () => Promise<unknown>, bad?: boolean) => {
    clearTimeout(timer.current)
    setToast({ text, undo, bad })
    timer.current = window.setTimeout(() => setToast(null), undo ? 9000 : 5000)
  }, [])

  const reload = useCallback(async () => {
    try {
      setData(await call<PanelData>('GET', '/panel/data'))
      setState('ready')
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState('login')
      else setState((s) => (s === 'ready' ? s : 'offline'))
    }
  }, [])

  useEffect(() => {
    void reload()
    const tick = setInterval(() => !document.hidden && void reload(), 30_000)
    const back = () => !document.hidden && void reload()
    const pop = (e: PopStateEvent) => setView(e.state ?? { screen: 'orders', id: 0 })
    document.addEventListener('visibilitychange', back)
    addEventListener('popstate', pop)
    history.replaceState(fromUrl(), '', '/panel')
    return () => {
      clearInterval(tick)
      document.removeEventListener('visibilitychange', back)
      removeEventListener('popstate', pop)
    }
  }, [reload])

  const go = useCallback((screen: Screen, id = 0) => {
    const next = { screen, id }
    history.pushState(next, '', '/panel')
    setView(next)
    scrollTo(0, 0)
  }, [])

  const act = useCallback(
    async (fn: () => Promise<unknown>, text?: string, undo?: () => Promise<unknown>) => {
      try {
        await fn()
        await reload()
        if (text) say(text, undo)
        return true
      } catch (e) {
        const code = e instanceof ApiError ? e.code : ''
        if (code === 'login') setState('login')
        say(code === 'network' ? 'Немає інтернету. Не збережено.' : 'Не вийшло. Спробуй ще раз.', undefined, true)
        return false
      }
    },
    [reload, say],
  )

  if (state === 'login') return <Login onDone={reload} />
  if (state === 'offline')
    return (
      <main className="login">
        <h1>Немає зв’язку</h1>
        <p>Перевір інтернет і спробуй ще раз.</p>
        <button className="b main" type="button" onClick={() => void reload()}>
          Оновити
        </button>
      </main>
    )
  if (!data) return <main className="login" aria-busy="true" />

  const { screen, id } = view
  const root = rootOf(screen)
  const fresh = data.orders.filter((o) => o.status === 0).length
  const away = resting(data.settings.rest, data.now.day)
  const ctx: Ctx = { data, go, reload, say, act }
  const order = data.orders.find((o) => o.id === id)

  const exit = () => setState('login')
  const tab = ([key, name, d]: [Screen, string, string], kind: string) => {
    const on = kind === 'side' ? screen === key : root === key
    return (
      <button key={key} type="button" className={kind} aria-current={on ? 'page' : undefined} onClick={() => go(key)}>
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
          <path d={d} />
        </svg>
        {name}
        {key === 'orders' && fresh > 0 && <span className="badge">{fresh}</span>}
      </button>
    )
  }

  return (
    <div className="pn">
      <header>
        {root !== screen && (
          <button type="button" className={root === 'more' ? 'back sub' : 'back'} aria-label="Назад" onClick={() => go(root)}>
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M15 5L8 12L15 19" />
            </svg>
          </button>
        )}
        <h1>{TITLES[screen]}</h1>
        {screen === 'orders' && (
          <button type="button" className="b main side" onClick={() => go('new')}>
            Додати заявку з дзвінка
          </button>
        )}
        {screen === 'orders' && (
          <button type="button" className="work" onClick={() => go('off')}>
            <span style={{ background: away ? '#c8102e' : '#1f8a4c' }} />
            {away ? 'Відпустка' : 'Приймаю'}
          </button>
        )}
      </header>

      <main className={'s-' + screen}>
        {screen === 'orders' && <Orders {...ctx} />}
        {screen === 'order' && (order ? <OrderCard key={order.id} order={order} {...ctx} /> : <p className="empty">Цієї заявки вже немає.</p>)}
        {screen === 'new' && <NewOrder {...ctx} />}
        {screen === 'clients' && <Clients {...ctx} />}
        {screen === 'prices' && <Prices {...ctx} />}
        {screen === 'works' && <Works {...ctx} />}
        {screen === 'more' && <More {...ctx} onExit={exit} />}
        {screen === 'off' && <Schedule {...ctx} />}
        {screen === 'contacts' && <Contacts {...ctx} />}
        {screen === 'reviews' && <Reviews {...ctx} />}
        {screen === 'faq' && <FaqEditor {...ctx} />}
        {screen === 'sources' && <Sources {...ctx} />}
      </main>

      <div className="foot">
        {toast && (
          <div role="status" className={toast.bad ? 'toast bad' : 'toast'}>
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  const { undo } = toast
                  setToast(null)
                  if (undo) void act(undo)
                }}
              >
                Повернути
              </button>
            )}
          </div>
        )}
        <nav aria-label="Розділи">
          <img className="side" src="/icons/icon.svg" alt="Velmoro Clean" width="44" height="44" />
          {TABS.map((t) => tab(t, t[0] === 'more' ? 'last' : ''))}
          {SIDE.map((t) => tab(t, 'side'))}
          <div className="side">
            <Actions {...ctx} onExit={exit} />
          </div>
        </nav>
      </div>
    </div>
  )
}
