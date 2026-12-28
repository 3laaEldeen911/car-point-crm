import { useEffect, useState } from 'react'
import { consumeRecoveryLink, setNewPassword, signOut, isLive } from '../lib/db'
import { usePrefs } from '../lib/prefs'
import Logo from '../components/Logo'
import PrefsToggles from '../components/PrefsToggles'

/*
  Where a recovery link lands, and where a signed-in person changes his own
  password. It works when the link is opened cold in a browser that never saw
  the request: the token comes from the URL and is verified here, so there is
  no code verifier to be missing.
*/
export default function SetPassword({ mode = 'recovery', onDone, inline = false }) {
  const { t } = usePrefs()
  const [state, setState] = useState(mode === 'change' ? 'ready' : 'checking')
  const [pw, setPw] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (mode === 'change') return
    let alive = true
    consumeRecoveryLink().then((res) => {
      if (!alive) return
      if (res.state === 'ready') setState('ready')
      else setState('expired')
    })
    return () => {
      alive = false
    }
  }, [mode])

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (pw.length < 8) {
      setError(t('pw.short'))
      return
    }
    if (pw !== again) {
      setError(t('pw.mismatch'))
      return
    }
    setBusy(true)
    try {
      await setNewPassword(pw)
      setSaved(true)
      setPw('')
      setAgain('')
    } catch (err) {
      setError(err.message === 'password-too-short' ? t('pw.short') : t('auth.generic'))
    } finally {
      setBusy(false)
    }
  }

  const card = inline
    ? 'w-full rounded-2xl border border-line bg-panel p-5'
    : 'w-full max-w-[380px] rounded-2xl border border-line bg-panel p-5 shadow-xl'

  return (
    <div
      className={inline ? '' : 'flex min-h-screen flex-col items-center justify-center gap-4 bg-bg px-4 py-10'}
      dir="auto"
    >
      {inline ? null : (
        <div className="flex w-full max-w-[380px] items-center justify-between">
          <Logo className="h-9" />
          <PrefsToggles />
        </div>
      )}

      {!isLive ? (
        <div className={card}>
          <p className="text-[14px] font-bold text-strong">{t('pw.notLive')}</p>
        </div>
      ) : state === 'checking' ? (
        <div className={card}>
          <span className="mx-auto block h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand-light" />
        </div>
      ) : state === 'expired' ? (
        <div className={card}>
          <h1 className="text-[18px] font-extrabold text-strong">{t('pw.expired')}</h1>
          <p className="mt-2 text-[13px] leading-6 text-body">{t('pw.expiredNote')}</p>
          <a
            href="#/dashboard"
            className="mt-4 flex h-11 items-center justify-center rounded-xl bg-gradient-to-b from-brand-light to-brand text-[14px] font-extrabold text-white"
          >
            {t('pw.toLogin')}
          </a>
        </div>
      ) : saved ? (
        <div className={card}>
          <h1 className="text-[18px] font-extrabold text-strong">{t('pw.saved')}</h1>
          <p className="mt-2 text-[13px] leading-6 text-body">{t('pw.savedNote')}</p>
          <button
            type="button"
            onClick={() => {
              if (mode === 'change') onDone?.()
              else window.location.hash = '#/dashboard'
            }}
            className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-b from-brand-light to-brand text-[14px] font-extrabold text-white"
          >
            {mode === 'change' ? t('pw.backToDash') : t('pw.toDash')}
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className={card}>
          <h1 className="text-[18px] font-extrabold text-strong">{t(mode === 'change' ? 'pw.changeTitle' : 'pw.title')}</h1>
          <p className="mt-1 text-[12.5px] leading-6 text-muted">{t(mode === 'change' ? 'pw.changeHint' : 'pw.subtitle')}</p>

          <label className="mt-4 block text-[12px] font-semibold text-body">{t('pw.new')}</label>
          <input
            type="password"
            dir="ltr"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            autoComplete="new-password"
            required
            className="field-box mt-1 h-11 w-full rounded-lg px-3 text-[14px] font-semibold text-fieldtext focus:border-brand-light focus:outline-none"
          />

          <label className="mt-2 block text-[12px] font-semibold text-body">{t('pw.repeat')}</label>
          <input
            type="password"
            dir="ltr"
            value={again}
            onChange={(e) => setAgain(e.target.value)}
            autoComplete="new-password"
            required
            className="field-box mt-1 h-11 w-full rounded-lg px-3 text-[14px] font-semibold text-fieldtext focus:border-brand-light focus:outline-none"
          />

          {error ? (
            <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-center text-[13px] font-semibold text-danger">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-b from-brand-light to-brand text-[14px] font-extrabold text-white disabled:opacity-60"
          >
            {busy ? t('pw.saving') : t('pw.save')}
          </button>

          {mode === 'change' ? (
            <button
              type="button"
              onClick={() => onDone?.()}
              className="mt-2 w-full text-center text-[12px] text-muted underline-offset-4 hover:underline"
            >
              {t('pw.cancel')}
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await signOut()
                window.location.hash = '#/dashboard'
              }}
              className="mt-2 w-full text-center text-[12px] text-muted underline-offset-4 hover:underline"
            >
              {t('pw.notMe')}
            </button>
          )}
        </form>
      )}
    </div>
  )
}
