import { useEffect, useState } from 'react'
import { Sum } from './Receipt'
import type { OrderState } from './useOrder'

export const OrderBar = ({ order, low, phone }: { order: OrderState; low: number; phone: string }) => {
  const [here, setHere] = useState(false)
  const sending = order.status === 'sending'

  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setHere(e.isIntersecting), { rootMargin: '-45% 0px -45% 0px' })
    seen.observe(document.getElementById('cena')!)
    return () => seen.disconnect()
  }, [])

  const ordering = here && order.status !== 'sent'
  return (
    <div className="bar">
      <span>{order.empty && !ordering ? `od ${low} zł` : <Sum sum={order.sum} />}</span>
      {ordering ? (
        <>
          {order.step > 1 && (
            <button type="button" onClick={() => order.go(order.step - 1)}>
              Wstecz
            </button>
          )}
          {order.step < 3 ? (
            <button key="next" type="button" className="bar-main" onClick={order.next}>
              Dalej
            </button>
          ) : (
            <button key="send" type="submit" form="kontakt-dane" className="bar-main" aria-disabled={sending}>
              {sending ? 'Wysyłam' : 'Zamów'}
            </button>
          )}
        </>
      ) : (
        <>
          <a href={phone}>Zadzwoń</a>
          <a className="bar-main" href="#cena">
            Zamów
          </a>
        </>
      )}
    </div>
  )
}
