import { useState } from 'react'
import { submitLead } from '../lib/db'
import Logo from '../components/Logo'
import { isValidEgyptPhone, normalizePhone, formatWhen, formatDateNumeric, formatTime } from '../lib/format'
import {
  IconUser,
  IconPhone,
  IconCar,
  IconCalendar,
  IconClock,
  IconNote,
  IconCheck,
  IconArrowStart
} from '../components/Icons'

const inputCls =
  'h-11 w-full rounded-lg border border-transparent bg-[#eef2f7] px-3 text-[15px] font-semibold text-[#0b1220] placeholder:font-normal placeholder:text-slate-400 focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/40'

function Tile({ children }) {
  return (
    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#1b2b47] bg-[#0d1a30] text-brand-light">
      {children}
    </div>
  )
}

function Row({ icon, label, error, children }) {
  return (
    <div className="rounded-xl border border-line bg-[#070d18] p-2.5">
      <div className="flex gap-3">
        <Tile>{icon}</Tile>
        <div className="min-w-0 flex-1">
          <label className="mb-1 block text-[13px] font-semibold text-slate-300">{label}</label>
          {children}
          {error ? <p className="mt-1 text-[12px] font-semibold text-rose-400">{error}</p> : null}
        </div>
      </div>
    </div>
  )
}

// Native pickers, but the visible box is ours: Chrome's own date text is
// "mm/dd/yyyy" and gets clipped on a phone. The real input sits on top,
// invisible, so tapping it still opens the system picker.
function Pickers({ type, value, onChange, placeholder, display }) {
  return (
    <div className="relative">
      <div className="flex h-11 w-full items-center rounded-lg bg-[#eef2f7] px-2 text-[13px] font-semibold text-[#0b1220]">
        <span className={display ? 'truncate' : 'truncate font-normal text-slate-400'}>{display || placeholder}</span>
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
      <div className="pointer-events-none absolute inset-0 bg-hex opacity-[0.35]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_60%_at_50%_-10%,rgba(37,99,235,0.22),transparent_60%)]" />
      <div className="streak-soft left-1/2 top-0 h-64 w-[520px] -translate-x-1/2" />
      <div className="streak -left-10 top-16 w-52 rotate-[24deg]" />
      <div className="streak -right-10 top-28 w-44 -rotate-[24deg]" />
      <div className="streak bottom-24 -left-12 w-48 rotate-[18deg] opacity-60" />
      <div className="streak bottom-40 -right-12 w-40 -rotate-[18deg] opacity-60" />
    </>
  )
}

export default function LeadForm() {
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
  const [sent, setSent] = useState(null)
  const [trap, setTrap] = useState('')

  const set = (k) => (e) => {
    const v = e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((x) => ({ ...x, [k]: '', form: '' }))
  }

  function validate() {
    const e = {}
    if (form.name.trim().length < 2) e.name = 'اكتب اسمك بالكامل'
    if (!isValidEgyptPhone(form.phone)) e.phone = 'الرقم لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015'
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

    setState('sending')
    try {
      const src = new URLSearchParams(window.location.search).get('src') || 'facebook'
      await submitLead({ ...form, phone: normalizePhone(form.phone), source: src })
      setSent({ ...form })
      setState('done')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setState('idle')
      setErrors({ form: 'مش قادرين نسجل الطلب دلوقتي. جرب تاني، أو كلمنا على واتساب.' })
    }
  }

  function reset() {
    setForm({ name: '', phone: '', car: '', appointment_date: '', appointment_time: '', notes: '' })
    setSent(null)
    setState('idle')
    setErrors({})
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink">
      <Backdrop />

      <div className="relative mx-auto w-full max-w-md px-4 pb-10 pt-6">
        <header className="mb-5 text-center">
          <Logo className="mx-auto w-56 sm:w-64" />
        </header>

        <div className="relative mb-4 flex justify-center">
          <div
            className="bg-gradient-to-b from-[#2563eb] to-[#1e3a8a] px-12 py-2 text-center text-[17px] font-extrabold text-white shadow-glow"
            style={{ clipPath: 'polygon(10px 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0 50%)' }}
          >
            {state === 'done' ? 'تم الاستلام' : 'بيانات العميل'}
          </div>
        </div>

        {state === 'done' ? (
          <div className="rounded-3xl border border-line bg-panel/90 p-6 text-center shadow-2xl backdrop-blur">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <IconCheck className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-extrabold text-white">تم استلام طلبك</h2>
            <p className="mt-2 text-sm leading-7 text-slate-300">
              شكراً لثقتكم في <span className="font-bold text-white">CAR POINT</span>. تم تسجيل بياناتك،
              وهنتواصل معاك على رقمك في أقرب وقت لتأكيد الموعد.
            </p>

            {sent ? (
              <div className="mt-5 space-y-2 rounded-2xl border border-line bg-[#070d18] p-4 text-start text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">الاسم</span>
                  <span className="font-semibold text-white">{sent.name}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">الموبايل</span>
                  <span className="font-semibold text-white">{normalizePhone(sent.phone)}</span>
                </div>
                {sent.car ? (
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">العربية</span>
                    <span className="font-semibold text-white">{sent.car}</span>
                  </div>
                ) : null}
                {sent.appointment_date ? (
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">الموعد</span>
                    <span className="font-semibold text-white">
                      {formatWhen({ appointment_date: sent.appointment_date, appointment_time: sent.appointment_time })}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}

            <button
              type="button"
              onClick={reset}
              className="mt-6 h-12 w-full rounded-xl border border-line bg-[#0d1a30] font-bold text-white transition hover:border-brand-light/60"
            >
              إرسال طلب تاني
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3 rounded-3xl border border-line bg-panel/90 p-3.5 shadow-2xl backdrop-blur">
            <Row icon={<IconUser className="h-5 w-5" />} label="اسم العميل" error={errors.name}>
              <input
                className={inputCls}
                value={form.name}
                onChange={set('name')}
                placeholder="اكتب اسمك بالكامل"
                autoComplete="name"
                inputMode="text"
              />
            </Row>

            <Row icon={<IconPhone className="h-5 w-5" />} label="رقم الهاتف" error={errors.phone}>
              <input
                className={inputCls}
                value={form.phone}
                onChange={set('phone')}
                placeholder="01xxxxxxxxx"
                autoComplete="tel"
                inputMode="tel"
                dir="ltr"
                style={{ textAlign: 'right' }}
              />
            </Row>

            <Row icon={<IconCar className="h-5 w-5" />} label="السيارة" error={errors.car}>
              <input
                className={inputCls}
                value={form.car}
                onChange={set('car')}
                placeholder="مثال: كيا سول موديل 2017"
              />
            </Row>

            <div className="rounded-xl border border-line bg-[#070d18] p-2.5">
              <div className="flex gap-3">
                <Tile>
                  <IconCalendar className="h-5 w-5" />
                </Tile>
                <div className="min-w-0 flex-1">
                  <span className="mb-1 block text-[13px] font-semibold text-slate-300">الموعد والتاريخ</span>
                  <div className="relative grid grid-cols-[1.15fr_0.85fr] gap-3">
                    <div className="absolute inset-y-0 right-1/2 w-px bg-line" aria-hidden="true" />
                    <div className="pe-2">
                      <span className="mb-1 block text-[12px] text-slate-400">التاريخ</span>
                      <Pickers
                        type="date"
                        value={form.appointment_date}
                        onChange={set('appointment_date')}
                        placeholder="اختار التاريخ"
                        display={form.appointment_date ? formatDateNumeric(form.appointment_date) : ''}
                      />
                    </div>
                    <div className="ps-2">
                      <span className="mb-1 block text-[12px] text-slate-400">الوقت</span>
                      <Pickers
                        type="time"
                        value={form.appointment_time}
                        onChange={set('appointment_time')}
                        placeholder="اختار الوقت"
                        display={form.appointment_time ? formatTime(form.appointment_time) : ''}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Row icon={<IconNote className="h-5 w-5" />} label="ملاحظات" error={errors.notes}>
              <textarea
                className="min-h-[76px] w-full resize-none rounded-lg border border-transparent bg-[#eef2f7] px-3 py-2 text-[15px] font-semibold text-[#0b1220] placeholder:font-normal placeholder:text-slate-400 focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/40"
                value={form.notes}
                onChange={set('notes')}
                placeholder="أي تفاصيل تحب تقولها (اختياري)"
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
              <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center text-[13px] font-semibold text-rose-300">
                {errors.form}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={state === 'sending'}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] text-[16px] font-extrabold text-white shadow-glow transition active:scale-[0.99] disabled:opacity-60"
            >
              {state === 'sending' ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  جاري الإرسال…
                </>
              ) : (
                <>
                  إرسال الطلب
                  <IconArrowStart className="h-5 w-5" />
                </>
              )}
            </button>
          </form>
        )}

        <footer className="mt-6 flex flex-col items-center gap-2">
          <div className="rounded-md border border-brand-light/25 bg-brand/10 px-4 py-1.5 text-[13px] font-bold text-brand-light">
            شكراً لثقتكم
          </div>
          <p className="text-[11px] tracking-[0.25em] text-slate-500">CAR POINT · AUTOMOTIVE STORE</p>
        </footer>
      </div>
    </div>
  )
}
