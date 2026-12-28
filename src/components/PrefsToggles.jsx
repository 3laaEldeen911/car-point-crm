import { usePrefs } from '../lib/prefs'

function SunIcon(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
    </svg>
  )
}

function MoonIcon(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  )
}

// Language and theme, side by side, on every screen.
export default function PrefsToggles({ className = '' }) {
  const { prefs, setPrefs, t } = usePrefs()
  const btn =
    'grid h-11 w-11 place-items-center rounded-xl border border-line bg-panel text-[12px] font-bold text-body transition hover:border-brand-light/60 hover:text-strong'

  return (
    <div className={'flex items-center gap-2 ' + className}>
      <button
        type="button"
        onClick={() => setPrefs({ ...prefs, lang: prefs.lang === 'ar' ? 'en' : 'ar' })}
        aria-label={t('ui.lang')}
        title={t('ui.lang')}
        className={btn}
      >
        {prefs.lang === 'ar' ? 'EN' : 'AR'}
      </button>
      <button
        type="button"
        onClick={() => setPrefs({ ...prefs, theme: prefs.theme === 'dark' ? 'light' : 'dark' })}
        aria-label={t('ui.theme')}
        title={t('ui.theme')}
        className={btn}
      >
        {prefs.theme === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
      </button>
    </div>
  )
}
