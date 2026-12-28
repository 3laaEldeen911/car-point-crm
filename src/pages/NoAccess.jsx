import { useState } from 'react'
import { signOut } from '../lib/db'
import { usePrefs } from '../lib/prefs'
import Logo from '../components/Logo'
import PrefsToggles from '../components/PrefsToggles'
import { IconShield, IconLogout, IconBack } from '../components/Icons'

// Shown to anyone who signed in with Google but is not on the team list,
// or whose access was revoked. The dashboard is not rendered at all.
export default function NoAccess({ me, onDone }) {
  const { t } = usePrefs()
  const [busy, setBusy] = useState(false)
  const profile = me?.profile
  const message = String(me?.error || '')
  // A missing table or function means the project was never set up; anything
  // else is a real failure and must not send the person to the schema.sql
  // instructions. Either way they get the message and a retry, not a dead end.
  const setupError = /does not exist|could not find the function|schema cache/i.test(message)
  const failed = Boolean(message) && !setupError
  const pending = profile?.status === 'pending'
  const revoked = profile?.status === 'revoked'
  const email = me?.session?.user?.email || profile?.email || ''

  const title = setupError
    ? t('access.setupTitle')
    : failed
      ? t('access.errorTitle')
      : revoked
        ? t('access.revokedTitle')
        : pending
          ? t('access.pendingTitle')
          : t('access.noneTitle')
  const body = setupError
    ? t('access.setupBody')
    : failed
      ? t('access.errorBody')
      : revoked
        ? t('access.revokedBody')
        : pending
          ? t('access.pendingBody')
          : t('access.noneBody')

  async function out() {
    setBusy(true)
    try {
      await signOut()
      onDone()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-hex opacity-30" />

      <div className="relative w-full max-w-sm">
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
          <Logo className="mx-auto w-40" />
        </div>

        <div className="card-shadow rounded-3xl border border-line bg-panel p-5 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-warn/30 bg-warn/10 text-warn">
            <IconShield className="h-6 w-6" />
          </span>

          <h1 className="mt-3 text-[17px] font-extrabold text-strong">{title}</h1>
          <p className="mt-1 text-[13px] leading-6 text-muted">{body}</p>

          {email ? (
            <div className="mt-4 rounded-xl border border-line bg-sunken px-3 py-2">
              <p className="text-[11px] font-bold text-dim">{t('access.emailLabel')}</p>
              <p dir="ltr" className="mt-0.5 truncate text-[13px] font-semibold text-strong">
                {email}
              </p>
            </div>
          ) : null}

          {setupError || failed ? (
            <p dir="ltr" className="mt-3 break-words rounded-lg bg-raise px-3 py-2 text-start text-[11px] leading-5 text-dim">
              {me.error}
            </p>
          ) : null}

          {setupError || failed ? (
            <button
              type="button"
              onClick={onDone}
              className="mt-4 h-11 w-full rounded-xl border border-line bg-raise text-[14px] font-bold text-strong"
            >
              {t('access.retry')}
            </button>
          ) : null}

          <button
            type="button"
            onClick={out}
            disabled={busy}
            className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-brand-light to-brand text-[14px] font-bold text-white disabled:opacity-60"
          >
            <IconLogout className="h-4 w-4" />
            {t('access.signout')}
          </button>

          {/* Without this, a signed-in person who is not on the team has no
              way back to the customer form except signing out. */}
          <a href="#/form" className="mt-3 block text-center text-[13px] text-muted underline-offset-4 hover:text-strong hover:underline">
            {t('login.back')}
          </a>
        </div>
      </div>
    </div>
  )
}
