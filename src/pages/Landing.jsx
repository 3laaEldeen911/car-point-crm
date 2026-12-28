import { usePrefs } from '../lib/prefs'
import Logo from '../components/Logo'
import Backdrop from '../components/Backdrop'
import PrefsToggles from '../components/PrefsToggles'
import { IconArrowStart, IconCalendar, IconLock } from '../components/Icons'

// The root page: the storefront, with no form on it. The form opens from the
// shared link (#/form) or from the button here, so a visitor who lands on the
// bare address still has a way in.
export default function Landing() {
  const { t, dir } = usePrefs()

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      <Backdrop />

      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col px-4 pb-10 pt-4">
        <div className="mb-2 flex items-center justify-end gap-2">
          <PrefsToggles />
          <a
            href="#/dashboard"
            aria-label={t('dash.title')}
            title={t('dash.title')}
            className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-panel text-dim transition hover:border-brand-light/60 hover:text-strong"
          >
            <IconLock className="h-4 w-4" />
          </a>
        </div>

        <header className="mb-5 text-center">
          <Logo className="mx-auto w-56 sm:w-64" />
        </header>

        <div className="relative mb-4 flex justify-center">
          <div
            className="bg-gradient-to-b from-brand-light to-brand-deep px-12 py-2 text-center text-[17px] font-extrabold text-white shadow-glow"
            style={{ clipPath: 'polygon(10px 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0 50%)' }}
          >
            {t('home.badge')}
          </div>
        </div>

        <div className="card-shadow my-auto flex flex-col justify-center rounded-3xl border border-line bg-panel p-6 text-center">
          <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full border border-brand-light/30 bg-brand/10 text-brand-light">
            <IconCalendar className="h-8 w-8" />
          </div>

          <h1 className="text-[22px] font-extrabold leading-9 text-strong">{t('home.title')}</h1>
          <p className="mx-auto mt-2 max-w-[19rem] text-sm leading-7 text-body">{t('home.body')}</p>

          <a
            href="#/form"
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-brand-light to-brand text-[16px] font-extrabold text-white shadow-glow transition active:scale-[0.99]"
          >
            {t('home.cta')}
            <IconArrowStart className={'h-5 w-5 ' + (dir === 'rtl' ? '' : 'rotate-180')} />
          </a>

          <p className="mt-3 text-[12px] text-muted">{t('home.note')}</p>
        </div>

        <footer className="mt-6 flex flex-col items-center gap-2">
          <div className="rounded-md border border-brand-light/30 bg-brand/10 px-4 py-1.5 text-[13px] font-bold text-brand-light">
            {t('form.footer')}
          </div>
          <p className="text-[11px] tracking-[0.25em] text-dim">CAR POINT · AUTOMOTIVE STORE</p>
        </footer>
      </div>
    </div>
  )
}
