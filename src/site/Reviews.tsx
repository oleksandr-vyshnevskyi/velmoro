import { useState } from 'react'
import { REVIEW_SOURCES, reviewItem } from '../shared/catalog'
import type { SiteReview } from '../shared/types'
import { CarIcon } from './CarIcon'
import { Stars } from './icons'
import { Slider } from './Slider'

const LONG = 170

const Review = ({ review }: { review: SiteReview }) => {
  const [open, setOpen] = useState(false)
  const long = review.text.length > LONG
  const item = reviewItem(review.car)
  const from = REVIEW_SOURCES.find((s) => s.id === review.source)?.pl ?? ''
  const cut = review.text.lastIndexOf(' ', 150)
  return (
    <figure>
      <div>
        <Stars />
        <blockquote>
          {long && !open ? review.text.slice(0, cut > 0 ? cut : 150) + '…' : review.text}
          {long && (
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? 'Zwiń' : 'Czytaj całość'}
            </button>
          )}
        </blockquote>
      </div>
      <figcaption>
        <span>
          <strong>{review.name}</strong>
          {[item?.short, from].filter(Boolean).join(', ')}
        </span>
        {item && 'x1' in item && <CarIcon car={item} bg="#fff" />}
        {item && !('x1' in item) && (
          <svg viewBox="0 0 160 62" aria-hidden="true">
            <path d={item.d} fill="currentColor" fillRule="evenodd" />
          </svg>
        )}
      </figcaption>
    </figure>
  )
}

export const Reviews = ({ reviews }: { reviews: SiteReview[] }) => (
  <section id="opinie" className="reviews dark">
    <Slider title="Opinie" label="Opinie klientów" prev="Poprzednie opinie" next="Następne opinie">
      {reviews.map((r) => (
        <Review key={r.id} review={r} />
      ))}
    </Slider>
  </section>
)
