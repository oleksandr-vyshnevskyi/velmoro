import { useEffect, useState } from 'react'
import { CARS, FURNITURE, REVIEW_SOURCES, WORK_NAMES } from '../shared/catalog'
import { call, shrink } from './api'
import type { Ctx } from './Panel'

const nameUa = (pl: string) => WORK_NAMES.find((w) => w.pl === pl)?.ua ?? pl

const Shot = ({ title, file, onPick }: { title: string; file: File | null; onPick: (f: File) => void }) => {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!file) return setUrl('')
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return (
    <label className="shot">
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && onPick(e.target.files[0])} />
      {url && <img src={url} alt="" />}
      <span>
        <strong>{title}</strong>
        {file ? 'Змінити фото' : 'Обрати фото'}
      </span>
    </label>
  )
}

export const Works = ({ data, act, say }: Ctx) => {
  const [adding, setAdding] = useState(false)
  const [before, setBefore] = useState<File | null>(null)
  const [after, setAfter] = useState<File | null>(null)
  const [name, setName] = useState(WORK_NAMES[0].pl)
  const [busy, setBusy] = useState(false)

  const close = () => {
    setAdding(false)
    setBefore(null)
    setAfter(null)
  }

  const add = async () => {
    if (!before || !after || busy) return
    setBusy(true)
    try {
      const [a, b] = await Promise.all([shrink(before), shrink(after)])
      const ok = await act(async () => {
        const [x, y] = await Promise.all([call<{ id: string }>('POST', '/panel/photo', a), call<{ id: string }>('POST', '/panel/photo', b)])
        await call('POST', '/panel/works', { name, before: x.id, after: y.id })
      }, 'Фото вже на сайті')
      if (ok) close()
    } catch {
      say('Це фото не відкривається. Обери інше.')
    }
    setBusy(false)
  }

  const patch = (id: number, body: unknown) => call('PATCH', '/panel/works/' + id, body)

  return (
    <>
      {adding ? (
        <section className="card">
          <div className="two">
            <Shot title="До" file={before} onPick={setBefore} />
            <Shot title="Після" file={after} onPick={setAfter} />
          </div>
          <label className="lb" htmlFor="wt">
            Що на фото
          </label>
          <select className="in" id="wt" value={name} onChange={(e) => setName(e.target.value)}>
            {WORK_NAMES.map((w) => (
              <option key={w.pl} value={w.pl}>
                {w.ua}
              </option>
            ))}
          </select>
          <div className="two gap">
            <button className="b" type="button" onClick={close}>
              Скасувати
            </button>
            <button className="b main" type="button" disabled={!before || !after || busy} onClick={() => void add()}>
              {busy ? 'Завантажую' : 'На сайт'}
            </button>
          </div>
        </section>
      ) : (
        <button className="b main wide high" type="button" onClick={() => setAdding(true)}>
          Додати фото до і після
        </button>
      )}
      <p>
        <strong>Усього робіт: {data.works.length}</strong>
        {data.works.length > 0 && '. На сайті йдуть у цьому порядку.'}
      </p>
      <div className="stack">
        {data.works.map((w, i) => (
          <article key={w.id} className={w.hidden ? 'card pair off' : 'card pair'}>
            <div className="thumbs">
              <img src={w.before} alt="До" loading="lazy" />
              <img src={w.after} alt="Після" loading="lazy" />
            </div>
            <div>
              <strong>{nameUa(w.name)}</strong>
              <div className="tools">
                <button type="button" aria-label="Перемістити вище" disabled={!i} onClick={() => void act(() => patch(w.id, { swap: data.works[i - 1].id }))}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <path d="M12 19V5M6 11L12 5L18 11" />
                  </svg>
                </button>
                <button type="button" onClick={() => void act(() => patch(w.id, { hidden: !w.hidden }))}>
                  {w.hidden ? 'Показати' : 'Сховати'}
                </button>
                <button type="button" className="bad" onClick={() => void act(() => patch(w.id, { deleted: true }), 'Фото видалено', () => patch(w.id, { deleted: false }))}>
                  Видалити
                </button>
              </div>
            </div>
          </article>
        ))}
        {!data.works.length && <p className="empty">Блок «Przed i po» з’явиться на сайті після першого фото.</p>}
      </div>
    </>
  )
}

const Items = () => (
  <>
    <option value="">Не вказувати</option>
    {[...CARS, ...FURNITURE].map((e) => (
      <option key={e.id} value={e.id}>
        {e.ua}
      </option>
    ))}
  </>
)

export const Reviews = ({ data, act }: Ctx) => {
  const [form, setForm] = useState({ name: '', text: '', source: 'Google', car: '' })
  const set = (part: Partial<typeof form>) => setForm({ ...form, ...part })
  const ready = !!form.name.trim() && !!form.text.trim()
  const patch = (id: number, body: unknown) => call('PATCH', '/panel/reviews/' + id, body)

  const add = async () => {
    if (ready && (await act(() => call('POST', '/panel/reviews', form), 'Відгук уже на сайті'))) setForm({ ...form, name: '', text: '', car: '' })
  }

  return (
    <>
      <section className="card">
        <label className="lb first" htmlFor="rn">
          Ім’я клієнта
        </label>
        <input className="in" id="rn" value={form.name} onChange={(e) => set({ name: e.target.value })} />
        <label className="lb" htmlFor="rt">
          Що написав
        </label>
        <textarea className="in" id="rt" value={form.text} onChange={(e) => set({ text: e.target.value })} />
        <div className="two gap">
          <div>
            <label className="lb first" htmlFor="rs">
              Звідки відгук
            </label>
            <select className="in" id="rs" value={form.source} onChange={(e) => set({ source: e.target.value })}>
              {REVIEW_SOURCES.map((s) => (
                <option key={s.id}>{s.id}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="lb first" htmlFor="rc">
              Що чистили
            </label>
            <select className="in" id="rc" value={form.car} onChange={(e) => set({ car: e.target.value })}>
              <Items />
            </select>
          </div>
        </div>
        <button className="b main wide gap" type="button" disabled={!ready} onClick={() => void add()}>
          Додати на сайт
        </button>
      </section>
      <p>
        <strong>Усього відгуків: {data.reviews.length}</strong>
      </p>
      <div className="stack">
        {data.reviews.map((r) => (
          <article key={r.id} className={r.hidden ? 'card off' : 'card'}>
            <strong>{r.name}</strong> <span className="dim">з {r.source}</span>
            <p className="text">{r.text}</p>
            <label className="lb" htmlFor={'ri' + r.id}>
              Що чистили
            </label>
            <select className="in" id={'ri' + r.id} value={r.car} onChange={(e) => void act(() => patch(r.id, { car: e.target.value }), 'Збережено, на сайті вже нове', () => patch(r.id, { car: r.car }))}>
              <Items />
            </select>
            <div className="tools">
              <button type="button" onClick={() => void act(() => patch(r.id, { hidden: !r.hidden }))}>
                {r.hidden ? 'Показати' : 'Сховати'}
              </button>
              <button type="button" className="bad" onClick={() => void act(() => patch(r.id, { deleted: true }), 'Відгук видалено', () => patch(r.id, { deleted: false }))}>
                Видалити
              </button>
            </div>
          </article>
        ))}
        {!data.reviews.length && <p className="empty">Відгуків ще немає. Блок на сайті з’явиться після першого.</p>}
      </div>
    </>
  )
}
