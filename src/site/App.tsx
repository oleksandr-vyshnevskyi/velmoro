import { useEffect, useState } from 'react'
import { DISTRICTS, districtYes } from '../shared/catalog'
import { addDays, digits, showPhone, telegramLink, whatsappLink } from '../shared/logic'
import { dateText } from '../shared/polish'
import type { Site } from '../shared/types'
import { Faq } from './Faq'
import { Footer } from './Footer'
import { Hero } from './Hero'
import { OrderBar } from './OrderBar'
import { OrderSection } from './OrderSection'
import { Reviews } from './Reviews'
import { click, visit } from './track'
import { useOrder } from './useOrder'
import { Way } from './Way'
import { Works } from './Works'
import { Zones } from './Zones'
import { src, srcSet } from './photos'

export const App = ({ site }: { site: Site }) => {
  const order = useOrder(site)
  const [policy, setPolicy] = useState(false)
  const phone = { href: 'tel:+' + digits(site.contacts.phone), text: showPhone(site.contacts.phone) }

  useEffect(visit, [])

  useEffect(() => {
    const track = (e: MouseEvent) => {
      const href = (e.target as Element).closest('a')?.href ?? ''
      if (href.startsWith('tel:')) click('call')
      else if (href.startsWith('https://wa.me/')) click('whatsapp')
      else if (href.startsWith('https://t.me/')) click('telegram')
    }
    document.addEventListener('click', track)
    return () => document.removeEventListener('click', track)
  }, [])

  return (
    <>
      {order.away && (
        <div role="status" className="away">
          <strong>Do {dateText(addDays(order.min, -1))} nie pracuję.</strong>
          <a href="#cena">Zamów termin od {dateText(order.min)}</a>
        </div>
      )}
      <Hero phone={phone} low={site.prices.s.price} works={site.works.length > 0} reviews={site.reviews.length > 0} />
      <main>
        <OrderSection site={site} order={order} phone={phone} onPolicy={() => setPolicy(true)} />
        <Zones />
        <Way />
        {site.works.length > 0 && <Works works={site.works} />}
        {site.reviews.length > 0 && <Reviews reviews={site.reviews} />}
        <section className="area">
          <img src={src('warsaw')} srcSet={srcSet('warsaw')} sizes="(max-width: 760px) 1200px, 100vw" alt="Panorama Warszawy z Wisłą i mostem Świętokrzyskim" loading="lazy" />
          <div className="area-card">
            <h2>Gdzie dojeżdżam</h2>
            <p>Cała Warszawa. Dojazd 0 zł.</p>
            <label htmlFor="dzielnica">Twoja dzielnica</label>
            <div className="area-row">
              <select id="dzielnica" value={order.form.district} onChange={(e) => order.set({ district: e.target.value })}>
                <option value="">Wybierz dzielnicę</option>
                {DISTRICTS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              <a className="btn press" href="#cena">
                Policz cenę
              </a>
            </div>
            <p role="status" className="area-yes">
              {districtYes(order.form.district)}
            </p>
          </div>
        </section>
        {site.faq.length > 0 && <Faq faq={site.faq} />}
      </main>
      <Footer
        site={site}
        phone={phone}
        whatsapp={whatsappLink(site.contacts.whatsapp, 'Dzień dobry, chcę zapytać o sprzątanie auta.')}
        telegram={telegramLink(site.contacts, 'Dzień dobry, chcę zapytać o sprzątanie auta.')}
        policy={policy}
        setPolicy={setPolicy}
      />
      <OrderBar order={order} low={site.prices.s.price} phone={phone.href} />
    </>
  )
}
