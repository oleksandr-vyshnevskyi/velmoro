import { type FormEvent, useState } from 'react'
import { ApiError, call } from './api'

const TEXT: Record<string, string> = {
  network: 'Немає інтернету. Перевір з’єднання і спробуй ще раз.',
  limit: 'Забагато спроб. Зачекай і спробуй пізніше.',
  telegram: 'Telegram ще не підключений. Увійди ключем власника.',
  old: 'Код уже не діє або його просили на іншому пристрої. Натисни «Назад» і надішли новий.',
  wrong: 'Не підходить. Перевір і введи ще раз.',
}

export const Login = ({ onDone }: { onDone: () => void }) => {
  const [step, setStep] = useState<'start' | 'code' | 'key'>('start')
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (fn: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'server'
      setError(TEXT[code] ?? 'Щось не спрацювало. Спробуй ще раз.')
      if (code === 'telegram') setStep('key')
    }
    setBusy(false)
  }

  const ask = () =>
    run(async () => {
      await call('POST', '/login/code')
      setValue('')
      setStep('code')
    })

  const enter = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => {
      await call('POST', '/login', step === 'key' ? { key: value } : { code: value })
      onDone()
    })
  }

  return (
    <main className="login">
      <img src="/icons/icon.svg" alt="" width="72" height="72" />
      <h1>Вхід у панель</h1>
      {step === 'start' ? (
        <>
          <p>Код прийде в Telegram, у чат з ботом.</p>
          <button className="b main" type="button" onClick={ask}>
            {busy ? 'Надсилаю' : 'Надіслати код'}
          </button>
        </>
      ) : (
        <form onSubmit={enter}>
          <label className="lb" htmlFor="code">
            {step === 'key' ? 'Ключ власника' : 'Код з Telegram'}
          </label>
          <input
            key={step}
            className="in"
            id="code"
            autoFocus
            type={step === 'key' ? 'password' : 'text'}
            inputMode={step === 'key' ? 'text' : 'numeric'}
            autoComplete={step === 'key' ? 'current-password' : 'one-time-code'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button className="b main" type="submit" disabled={!value.trim()}>
            {busy ? 'Перевіряю' : 'Увійти'}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      <button
        className="link"
        type="button"
        onClick={() => {
          setError('')
          setValue('')
          setStep(step === 'start' ? 'key' : 'start')
        }}
      >
        {step === 'start' ? 'Увійти ключем власника' : 'Назад'}
      </button>
    </main>
  )
}
