import { useRef, useState } from 'react'
import { client, submitLead } from '../lib/db'
import { isValidEgyptPhone, normalizePhone, formatWhenShort, formatDateNumeric, formatTime } from '../lib/format'
import { usePrefs } from '../lib/prefs'
import Logo from '../components/Logo'
import PrefsToggles from '../components/PrefsToggles'
import {
  IconUser,
  IconPhone,
  IconCar,
  IconCalendar,
  IconNote,
  IconCheck,
  IconArrowStart,
  IconLock
} from '../components/Icons'

const inputCls =
  'field-box h-11 w-full rounded-lg px-3 text-[15px] font-semibold text-fieldtext placeholder:font-normal placeholder:text-fieldph focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/40'

function Tile({ children }) {
  return (
    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-line bg-raise text-brand-light">
      {children}
    </div>
  )
}

function Row({ icon, label, error, children }) {
  return (
    <div className="rounded-xl border border-line bg-sunken p-2.5">
      <div className="flex gap-3">
        <Tile>{icon}</Tile>
        <div className="min-w-0 flex-1">
          <label className="mb-1 block text-[13px] font-semibold text-body">{label}</label>
          {children}
          {error ? <p className="mt-1 text-[12px] font-semibold text-danger">{error}</p> : null}
        </div>
      </div>
    </div>
  )
}

// Native pickers, but the visible box is ours: the browser's own date text is
// "mm/dd/yyyy" and gets clipped on a phone. The real input sits on top,
// invisible, so tapping it still opens the system picker.
function Pickers({ type, value, onChange, placeholder, display }) {
  return (
    <div className="relative">
      <div className="field-box flex h-11 w-full items-center rounded-lg px-2 text-[13px] font-semibold text-fieldtext">
        <span className={display ? 'truncate' : 'truncate font-normal text-fieldph'}>{display || placeholder}</span>
      </div>
      <input
        type={type}
        value={value}
        onChange={onChange}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker && e.currentTarget.showPicker()
          } catch (err) {
            /* some browsers refuse a programmatic open; the input still works */
          }
        }}
        aria-label={placeholder}
        className="absolute inset-0 h-full w-full cursor-pointer rounded-lg opacity-0"
      />
    </div>
  )
}

function Backdrop() {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 bg-hex opacity-40" />
      <div className="decor-glow pointer-events-none absolute inset-0" />
      <div className="streak-soft start-1/2 top-0 h-64 w-[520px] -translate-x-1/2" />
      <div className="streak -start-10 top-16 w-52 rotate-[24deg]" />
      <div className="streak -end-10 top-28 w-44 -rotate-[24deg]" />
      <div className="streak bottom-24 -start-12 w-48 rotate-[18deg] opacity-60" />
      <div className="streak bottom-40 -end-12 w-40 -rotate-[18deg] opacity-60" />
    </>
  )
}

export default function LeadForm() {
  const { t, lang, dir } = usePrefs()
  const [form, setForm] = useState({
    name: '',
    phone: '',
    car: '',
    appointment_date: '',
    appointment_time: '',
    notes: ''
  })
  const [errors, setErrors] = useState({})
  const [state, setState] = useState('idle') // idle | sending | done
  const submittingRef = useRef(false) // guards against a double tap creating two leads
  const [sent, setSent] = useState(null)
  const [trap, setTrap] = useState('')
  const warmedRef = useRef(false)

  // Runs once, on the first tap into any field.
  function warm() {
    if (warmedRef.current) return
    warmedRef.current = true
    client()
  }

  const set = (k) => (e) => {
    const v = e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((x) => ({ ...x, [k]: '', form: '' }))
  }

  function validate() {
    const e = {}
    if (form.name.trim().length < 2) e.name = t('form.errName')
    if (!isValidEgyptPhone(form.phone)) e.phone = t('form.errPhone')
    return e
  }

  async function onSubmit(ev) {
    ev.preventDefault()
    if (trap) {
      // Honeypot filled: a bot. Show the same success screen, save nothing.
      setState('done')
      return
    }
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return

    if (submittingRef.current) return
    submittingRef.current = true
    setState('sending')
    try {
      const src = new URLSearchParams(window.location.search).get('src') || 'facebook'
      await submitLead({ ...form, phone: normalizePhone(form.phone), source: src })
      setSent({ ...form })
      setState('done')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      submittingRef.current = false
      setState('idle')
      const m = String((err && err.message) || '')
      const tooLong = /too long|value too long|check constraint|22001|23514/i.test(m)
      setErrors({ form: tooLong ? t('form.errLong') : t('form.errForm') })
    }
  }

  function reset() {
    submittingRef.current = false
    setForm({ name: '', phone: '', car: '', appointment_date: '', appointment_time: '', notes: '' })
    setSent(null)
    setState('idle')
    setErrors({})
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      <Backdrop />

      <div className="relative mx-auto w-full max-w-md px-4 pb-10 pt-4">
        <div className="mb-2 flex items-center justify-end gap-2">
          <PrefsToggles />
          {/* Quiet way through to the dashboard: an icon, not a signpost for
              customers reading this page. */}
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
            {state === 'done' ? t('form.received') : t('form.section')}
          </div>
        </div>

        {state === 'done' ? (
          <div className="card-shadow rounded-3xl border border-line bg-panel p-6 text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full border border-ok/30 bg-ok/10 text-ok">
              <IconCheck className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-extrabold text-strong">{t('form.doneTitle')}</h2>
            <p className="mt-2 text-sm leading-7 text-body">{t('form.doneBody')}</p>

            {sent ? (
              <div className="mt-5 space-y-2 rounded-2xl border border-line bg-sunken p-4 text-start text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-muted">{t('form.sumName')}</span>
                  <span className="font-semibold text-strong">{sent.name}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted">{t('form.sumPhone')}</span>
                  <span className="font-semibold text-strong">{normalizePhone(sent.phone)}</span>
                </div>
                {sent.car ? (
                  <div className="flex justify-between gap-3">
                    <span className="text-muted">{t('form.sumCar')}</span>
                    <span className="font-semibold text-strong">{sent.car}</span>
                  </div>
                ) : null}
                {sent.appointment_date ? (
                  <div className="flex justify-between gap-3">
                    <span className="text-muted">{t('form.sumWhen')}</span>
                    <span className="font-semibold text-strong">
                      {formatWhenShort({ appointment_date: sent.appointment_date, appointment_time: sent.appointment_time }, lang)}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}

            <button
              type="button"
              onClick={reset}
              className="mt-6 h-12 w-full rounded-xl border border-line bg-raise font-bold text-strong transition hover:border-brand-light/60"
            >
              {t('form.again')}
            </button>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            /* supabase-js is not needed until the form is sent. Start it when
               the person first touches the form, so pressing send does not
               wait for the download on a phone. */
            onFocusCapture={warm}
            className="card-shadow space-y-3 rounded-3xl border border-line bg-panel p-3.5"
          >
            <Row icon={<IconUser className="h-5 w-5" />} label={t('form.name')} error={errors.name}>
              <input
                className={inputCls}
                value={form.name}
                onChange={set('name')}
                placeholder={t('form.namePh')}
                autoComplete="name"
                inputMode="text"
                maxLength={80}
              />
            </Row>

            <Row icon={<IconPhone className="h-5 w-5" />} label={t('form.phone')} error={errors.phone}>
              <input
                className={inputCls}
                value={form.phone}
                onChange={set('phone')}
                placeholder={t('form.phonePh')}
                autoComplete="tel"
                inputMode="tel"
                maxLength={14}
                dir="ltr"
                style={{ textAlign: dir === 'rtl' ? 'right' : 'left' }}
              />
            </Row>

            <Row icon={<IconCar className="h-5 w-5" />} label={t('form.car')} error={errors.car}>
              <input className={inputCls} value={form.car} onChange={set('car')} placeholder={t('form.carPh')} maxLength={120} />
            </Row>

            <div className="rounded-xl border border-line bg-sunken p-2.5">
              <div className="flex gap-3">
                <Tile>
                  <IconCalendar className="h-5 w-5" />
                </Tile>
                <div className="min-w-0 flex-1">
                  <span className="mb-1 block text-[13px] font-semibold text-body">{t('form.when')}</span>
                  <div className="relative grid grid-cols-[1.15fr_0.85fr] gap-3">
                    <div className="absolute inset-y-0 start-1/2 w-px bg-line" aria-hidden="true" />
                    <div className="pe-2">
                      <span className="mb-1 block text-[12px] text-muted">{t('form.date')}</span>
                      <Pickers
                        type="date"
                        value={form.appointment_date}
                        onChange={set('appointment_date')}
                        placeholder={t('form.datePh')}
                        display={form.appointment_date ? formatDateNumeric(form.appointment_date) : ''}
                      />
                    </div>
                    <div className="ps-2">
                      <span className="mb-1 block text-[12px] text-muted">{t('form.time')}</span>
                      <Pickers
                        type="time"
                        value={form.appointment_time}
                        onChange={set('appointment_time')}
                        placeholder={t('form.timePh')}
                        display={form.appointment_time ? formatTime(form.appointment_time, lang) : ''}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Row icon={<IconNote className="h-5 w-5" />} label={t('form.notes')} error={errors.notes}>
              <textarea
                className="field-box min-h-[76px] w-full resize-none rounded-lg px-3 py-2 text-[15px] font-semibold text-fieldtext placeholder:font-normal placeholder:text-fieldph focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/40"
                value={form.notes}
                onChange={set('notes')}
                placeholder={t('form.notesPh')}
                maxLength={1000}
              />
            </Row>

            {/* honeypot: bots fill this, people never see it */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={trap}
              onChange={(e) => setTrap(e.target.value)}
              className="pointer-events-none absolute h-0 w-0 opacity-0"
              aria-hidden="true"
            />

            {errors.form ? (
              <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-center text-[13px] font-semibold text-danger">
                {errors.form}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={state === 'sending'}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-brand-light to-brand text-[16px] font-extrabold text-white shadow-glow transition active:scale-[0.99] disabled:opacity-60"
            >
              {state === 'sending' ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  {t('form.sending')}
                </>
              ) : (
                <>
                  {t('form.submit')}
                  <IconArrowStart className={'h-5 w-5 ' + (dir === 'rtl' ? '' : 'rotate-180')} />
                </>
              )}
            </button>
          </form>
        )}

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
