import type { Faq as Item } from '../shared/types'

export const Faq = ({ faq }: { faq: Item[] }) => (
  <section id="pytania" className="faq">
    <h2>Pytania</h2>
    <div>
      {faq.map((f, i) => (
        <details key={f.q} open={i === 0}>
          <summary>
            {f.q}
            <span aria-hidden="true">+</span>
          </summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  </section>
)
