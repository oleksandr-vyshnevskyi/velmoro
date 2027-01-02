import { EMAIL } from '../shared/catalog'
import { capital, freeText, hoursText } from '../shared/polish'
import type { Site } from '../shared/types'
import { Telegram, Whatsapp } from './icons'

type Props = {
  site: Site
  phone: { href: string; text: string }
  whatsapp: string
  telegram: string
  policy: boolean
  setPolicy: (open: boolean) => void
}

export const Footer = ({ site, phone, whatsapp, telegram, policy, setPolicy }: Props) => (
  <footer id="kontakt" className="footer dark">
    <div className="footer-head">
      <h2>Zadzwoń albo napisz</h2>
      <p>{capital([hoursText(site.days), freeText(site.days)].filter(Boolean).join(', '))}</p>
    </div>
    <a className="footer-phone" href={phone.href}>
      {phone.text}
    </a>
    <a className="footer-mail" href={'mailto:' + EMAIL}>
      {EMAIL}
    </a>
    <div className="footer-cards">
      <a className="wa" href={whatsapp} target="_blank" rel="noopener">
        <strong>
          <Whatsapp />
          WhatsApp
        </strong>
        Wyślij zdjęcie, podam cenę.
      </a>
      <a className="tg" href={telegram} target="_blank" rel="noopener">
        <strong>
          <Telegram />
          Telegram
        </strong>
        Po polsku, ukraińsku i rosyjsku.
      </a>
      <a className="call" href="#cena">
        <strong>Zamówienie</strong>
        Podaj adres, dzień i godzinę.
      </a>
    </div>
    <nav aria-label="Stopka">
      <a href="#cena">Cena</a>
      <a href="#zakres">Co sprzątam</a>
      {site.works.length > 0 && <a href="#efekty">Efekty</a>}
      {site.reviews.length > 0 && <a href="#opinie">Opinie</a>}
      {site.faq.length > 0 && <a href="#pytania">Pytania</a>}
    </nav>
    <div id="prywatnosc" className="legal">
      <div>
        <p>© {site.today.slice(0, 4)} Velmoro Clean. Wszelkie prawa zastrzeżone.</p>
        <p>Mobilne sprzątanie samochodów z dojazdem, cała Warszawa</p>
        <button type="button" aria-expanded={policy} onClick={() => setPolicy(!policy)}>
          Polityka prywatności
        </button>
        <a href="https://vyshnevsky.com" target="_blank" rel="noopener">
          Created by vyshnevsky
        </a>
      </div>
      {policy && (
        <div className="policy">
          <h3>Polityka prywatności</h3>
          <p>
            <strong>Kto odpowiada za dane.</strong> Administratorem danych jest Elnur Alievi, Velmoro Clean, telefon {phone.text}, e-mail {EMAIL}.
          </p>
          <p>
            <strong>Jakie dane i po co.</strong> Numer telefonu, adres, termin, szczegóły zamówienia i imię, jeśli je podasz. Są potrzebne, żeby potwierdzić termin, dojechać i wykonać usługę (art. 6 ust. 1 lit. b RODO). Podanie danych jest dobrowolne, ale bez nich (poza imieniem) nie mogę przyjąć zamówienia. Przypomnienie o kolejnym sprzątaniu wyślę tylko za Twoją zgodą (art. 6 ust. 1 lit. a RODO). Możesz ją wycofać w każdej chwili, wystarczy wiadomość.
          </p>
          <p>
            <strong>Jak długo.</strong> Tak długo, jak to potrzebne do obsługi zamówienia i ewentualnych roszczeń. Dane do przypomnień do czasu wycofania zgody.
          </p>
          <p>
            <strong>Komu je przekazuję.</strong> Nie sprzedaję danych. Mają do nich dostęp tylko dostawcy, dzięki którym działa strona: Cloudflare (hosting i baza danych), Telegram (powiadomienie o zamówieniu) oraz OVHcloud (poczta, jeśli napiszesz e-mail). Cloudflare i Telegram mogą przetwarzać dane także poza Europejskim Obszarem Gospodarczym. Jeśli piszesz przez WhatsApp lub Telegram, obowiązują też zasady tych aplikacji.
          </p>
          <p>
            <strong>Twoje prawa.</strong> Możesz poprosić o dostęp do danych, ich poprawienie, usunięcie, przeniesienie lub ograniczenie przetwarzania. Wystarczy zadzwonić albo napisać na {EMAIL}. Możesz też złożyć skargę do Prezesa UODO.
          </p>
          <p>
            <strong>Pliki cookie i statystyki.</strong> Strona nie używa cookie do reklam ani statystyk. Liczy tylko wizyty, kliknięcia w telefon, WhatsApp i Telegram oraz to, skąd ktoś trafił na stronę, bez danych, po których można rozpoznać osobę.
          </p>
        </div>
      )}
    </div>
  </footer>
)
