import { useState } from 'react'
import { signIn, isLive, friendlyAuthError } from '../lib/db'
import { IconArrowStart } from '../components/Icons'
import Logo from '../components/Logo'

export default function Login({ onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(email.trim(), password)
      onDone()
    } catch (err) {
      setError(friendlyAuthError(err.message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-hex opacity-30" />
      <div className="streak-soft left-1/2 top-0 h-72 w-[520px] -translate-x-1/2" />

      <div className="relative w-full max-w-sm">
        <div className="mb-6 text-center">
          <Logo className="mx-auto w-48" />
        </div>

        <form onSubmit={submit} className="rounded-3xl border border-line bg-panel/90 p-5 shadow-2xl backdrop-blur">
          <h1 className="text-center text-lg font-extrabold text-white">لوحة التحكم</h1>
          <p className="mt-1 text-center text-[13px] text-slate-400">ادخل ببيانات حسابك عشان تشوف العملاء</p>

          <label className="mt-5 block text-[13px] font-semibold text-slate-300">الإيميل</label>
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-transparent bg-[#eef2f7] px-3 text-[15px] font-semibold text-[#0b1220] focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/40"
            placeholder="you@example.com"
            autoComplete="username"
            required
          />

          <label className="mt-3 block text-[13px] font-semibold text-slate-300">الباسورد</label>
          <input
            type="password"
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-transparent bg-[#eef2f7] px-3 text-[15px] font-semibold text-[#0b1220] focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/40"
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />

          {error ? (
            <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center text-[13px] font-semibold text-rose-300">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] font-extrabold text-white shadow-glow active:scale-[0.99] disabled:opacity-60"
          >
            {busy ? 'بيدخل…' : 'دخول'}
            <IconArrowStart className="h-5 w-5" />
          </button>

          {!isLive ? (
            <p className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-center text-[12px] leading-6 text-amber-200">
              نسخة تجريبية: البيانات محفوظة على الجهاز ده بس، والدخول بأي إيميل وباسورد.
            </p>
          ) : null}

          <a href="#/" className="mt-4 block text-center text-[13px] text-slate-400 underline-offset-4 hover:text-white hover:underline">
            رجوع لفورم العملاء
          </a>
        </form>
      </div>
    </div>
  )
}
