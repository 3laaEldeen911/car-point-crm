import { useState } from 'react'
import { signInWithGoogle, signInWithPassword, signInDemo, isLive, friendlyAuthError, requestPasswordReset } from '../lib/db'
import { usePrefs } from '../lib/prefs'
import Logo from '../components/Logo'
import PrefsToggles from '../components/PrefsToggles'
import { IconBack } from '../components/Icons'

// Google's mark, in its own colours. The button stays white in both themes.
function GoogleMark({ className = '' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-2.8-.4-4H24v7.6h12.1c-.2 2-1.6 5-4.5 7l-.1.4 6.5 5 .4.1c4.1-3.8 6.6-9.4 6.6-16.1Z" />
      <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-6.9-5.4c-1.9 1.3-4.4 2.2-7.6 2.2-5.7 0-10.5-3.8-12.2-9l-.4.1-6.7 5.2-.1.4C8.2 41 15.5 46 24 46Z" />
      <path fill="#FBBC05" d="M11.8 28.5A14 14 0 0 1 11 24c0-1.6.3-3.1.8-4.5l-.1-.4-6.8-5.3-.2.2A22 22 0 0 0 2 24c0 3.6.9 7 2.5 10l7.3-5.5Z" />
      <path fill="#EA4335" d="M24 10.4c4 0 6.7 1.7 8.3 3.2l6-5.9C34.8 4.3 29.9 2 24 2 15.5 2 8.2 7 4.5 14.1l7.3 5.4C13.5 14.2 18.3 10.4 24 10.4Z" />
    </svg>
  )
}

export default function Login({ onDone }) {
  const { t } = usePrefs()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [demoBusy, setDemoBusy] = useState(false)
  const [usePassword, setUsePassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [forgotNote, setForgotNote] = useState('')

  async function withGoogle() {
    setError('')
    setBusy(true)
    try {
      await signInWithGoogle()
      // the browser leaves for Google here; nothing after this runs
    } catch (err) {
      setError(friendlyAuthError(err.message, t))
      setBusy(false)
    }
  }

  async function withPassword(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signInWithPassword(email, password)
      onDone()
    } catch (err) {
      setError(friendlyAuthError(err.message, t))
    } finally {
      setBusy(false)
    }
  }

  // He sets his own password: this only asks Supabase to send the link, and
  // the site never learns what he chooses.
  async function forgot() {
    setError('')
    setForgotNote('')
    if (!email.trim()) {
      setError(t('login.forgotNeedEmail'))
      return
    }
    setBusy(true)
    try {
      await requestPasswordReset(email)
      setForgotNote(t('login.forgotSent'))
    } catch (err) {
      setError(friendlyAuthError(err.message, t))
    } finally {
      setBusy(false)
    }
  }

  async function withDemo() {
    setError('')
    setDemoBusy(true)
    try {
      await signInDemo()
      onDone()
    } catch (err) {
      setError(friendlyAuthError(err.message, t))
      setDemoBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-hex opacity-30" />
      <div className="streak-soft start-1/2 top-0 h-72 w-[520px] -translate-x-1/2" />

      <div className="relative w-full max-w-sm">
        {/* The way back to the customer form sits at the top, not only at the
            bottom of the card: with the email form open or an error showing,
            the bottom of the card is below the fold on a phone. */}
        <div className="mb-4 flex items-center justify-between">
          <a
            href="#/form"
            aria-label={t('login.back')}
            title={t('login.back')}
            className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-panel text-body"
          >
            <IconBack className="h-4 w-4 rtl:-scale-x-100" />
          </a>
          <PrefsToggles />
        </div>

        <div className="mb-6 text-center">
          <Logo className="mx-auto w-48" />
        </div>

        <div className="card-shadow rounded-3xl border border-line bg-panel p-5">
          <h1 className="text-center text-lg font-extrabold text-strong">{t('login.title')}</h1>

          <button
            type="button"
            onClick={withGoogle}
            disabled={busy || !isLive}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-white text-[15px] font-bold text-[#1f1f1f] transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <GoogleMark className="h-5 w-5" />
            {busy ? t('login.googleBusy') : t('login.google')}
          </button>

          {!isLive ? (
            <p className="mt-2 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-center text-[12px] leading-6 text-warn">
              {t('login.notConfigured')}
            </p>
          ) : null}

          {error ? (
            <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-center text-[13px] font-semibold text-danger">
              {error}
            </p>
          ) : null}

          {isLive && !usePassword ? (
            <button
              type="button"
              onClick={() => { setUsePassword(true); setError('') }}
              className="mt-3 w-full text-center text-[12.5px] font-semibold text-brand-light underline-offset-4 hover:underline"
            >
              {t('login.usePassword')}
            </button>
          ) : null}

          {isLive && usePassword ? (
            <form onSubmit={withPassword} className="mt-3 border-t border-line pt-3">
              <label className="block text-[12px] font-semibold text-body">{t('login.email')}</label>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
                className="field-box mt-1 h-11 w-full rounded-lg px-3 text-[14px] font-semibold text-fieldtext focus:border-brand-light focus:outline-none"
              />
              <label className="mt-2 block text-[12px] font-semibold text-body">{t('login.password')}</label>
              <input
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                className="field-box mt-1 h-11 w-full rounded-lg px-3 text-[14px] font-semibold text-fieldtext focus:border-brand-light focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-b from-brand-light to-brand text-[14px] font-extrabold text-white disabled:opacity-60"
              >
                {busy ? t('login.busy') : t('login.submit')}
              </button>
              <button
                type="button"
                onClick={forgot}
                disabled={busy}
                className="mt-2 w-full text-center text-[12.5px] font-semibold text-brand-light underline-offset-4 hover:underline disabled:opacity-60"
              >
                {t('login.forgot')}
              </button>
              {forgotNote ? (
                <p className="mt-2 rounded-lg border border-line bg-raise px-3 py-2 text-center text-[12px] leading-5 text-body">
                  {forgotNote}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => { setUsePassword(false); setError(''); setForgotNote('') }}
                className="mt-2 w-full text-center text-[12px] text-muted underline-offset-4 hover:underline"
              >
                {t('login.useGoogle')}
              </button>
            </form>
          ) : null}

          {!isLive ? (
            <div className="mt-4 border-t border-line pt-4">
              <button
                type="button"
                onClick={withDemo}
                disabled={demoBusy}
                className="flex h-11 w-full items-center justify-center rounded-xl border border-brand-light/50 bg-brand/10 text-[14px] font-bold text-strong disabled:opacity-60"
              >
                {t('login.demoEnter')}
              </button>
              <p className="mt-2 text-center text-[11px] leading-5 text-dim">{t('login.demoNote')}</p>
            </div>
          ) : null}

          <a href="#/form" className="mt-4 block text-center text-[13px] text-muted underline-offset-4 hover:text-strong hover:underline">
            {t('login.back')}
          </a>
        </div>
      </div>
    </div>
  )
}
