import type { SiteWork } from '../shared/types'
import { Compare } from './Compare'
import { Slider } from './Slider'

export const Works = ({ works }: { works: SiteWork[] }) => (
  <section id="efekty" className="works">
    <Slider title="Przed i po" label="Zdjęcia przed i po" prev="Poprzednie zdjęcia" next="Następne zdjęcia">
      {works.map((w, i) => (
        <Compare key={w.id} work={w} hint={i === 0} />
      ))}
    </Slider>
  </section>
)
