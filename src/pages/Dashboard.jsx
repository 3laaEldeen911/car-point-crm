import { useCallback, useEffect, useMemo, useState } from 'react'
import { listLeads, updateLead, deleteLead, isLive, signOut } from '../lib/db'
import {
  STATUSES,
  statusInfo,
  telHref,
  whatsappHref,
  formatWhen,
  timeAgo,
  normalizePhone
} from '../lib/format'
import {
  IconPhone,
  IconWhatsapp,
  IconCar,
  IconCalendar,
  IconSearch,
  IconRefresh,
  IconLogout,
  IconLink,
  IconTrash,
  IconClose
} from '../components/Icons'
import Logo from '../components/Logo'

function StatChip({ active, label, count, dot, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-[13px] font-bold transition ${
        active ? 'border-brand-light/60 bg-brand/20 text-white' : 'border-line bg-panel text-slate-300 hover:border-brand-light/30'
      }`}
    >
      {dot ? <span className={`h-2 w-2 rounded-full ${dot}`} /> : null}
      {label}
      <span className={`rounded-md px-1.5 py-0.5 text-[11px] ${active ? 'bg-white/15 text-white' : 'bg-white/5 text-slate-400'}`}>
        {count}
      </span>
    </button>
  )
}

function LeadCard({ lead, open, onToggle, onStatus, onSaveNote, onDelete, busy }) {
  const [note, setNote] = useState(lead.agent_note || '')
  useEffect(() => {
    setNote(lead.agent_note || '')
  }, [lead.agent_note])

  const s = statusInfo(lead.status)
  const when = formatWhen(lead)
  const tel = telHref(lead.phone)
  const wa = whatsappHref(lead.phone, `أهلاً ${lead.name}، أنا من CAR POINT بخصوص العربية.`)
  const overdue =
    lead.appointment_date && lead.status !== 'won' && lead.status !== 'lost'
      ? new Date(lead.appointment_date + 'T23:59:59') < new Date()
      : false

  return (
    <div className="flex h-full flex-col rounded-2xl border border-line bg-panel/80 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[17px] font-extrabold text-white">{lead.name}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-400">
            {lead.car ? (
              <span className="inline-flex items-center gap-1">
                <IconCar className="h-4 w-4" />
                {lead.car}
              </span>
            ) : null}
            <span dir="ltr" className="inline-flex items-center gap-1 font-semibold text-slate-300">
              <IconPhone className="h-3.5 w-3.5" />
              {normalizePhone(lead.phone)}
            </span>
          </div>
        </div>
        <span className={`shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold ${s.chip}`}>{s.label}</span>
      </div>

      {when ? (
        <div className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-semibold ${overdue ? 'bg-amber-500/10 text-amber-300' : 'bg-white/5 text-slate-300'}`}>
          <IconCalendar className="h-3.5 w-3.5" />
          {when}
          {overdue ? <span className="text-amber-400">· فات</span> : null}
        </div>
      ) : null}

      {lead.notes ? <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-[13px] leading-6 text-slate-300">{lead.notes}</p> : null}

      <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
        <a
          href={tel || '#'}
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] text-[14px] font-bold text-white"
        >
          <IconPhone className="h-4 w-4" />
          اتصال
        </a>
        <a
          href={wa || '#'}
          target="_blank"
          rel="noreferrer"
          className="flex h-10 items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-[14px] font-bold text-emerald-300"
        >
          <IconWhatsapp className="h-4 w-4" />
          واتساب
        </a>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex-1 rounded-xl border border-line bg-[#0d1a30] py-2 text-[13px] font-bold text-slate-200"
        >
          {open ? 'إغلاق' : 'الحالة والملاحظات'}
        </button>
        <span className="text-[11px] text-slate-500">{timeAgo(lead.created_at)}</span>
      </div>

      {open ? (
        <div className="mt-3 space-y-3 rounded-xl border border-line bg-[#070d18] p-3">
          <div>
            <p className="mb-2 text-[12px] font-bold text-slate-400">غيّر الحالة</p>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((st) => (
                <button
                  key={st.key}
                  type="button"
                  disabled={busy || lead.status === st.key}
                  onClick={() => onStatus(lead, st.key)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[12px] font-bold transition disabled:opacity-100 ${
                    lead.status === st.key ? st.chip : 'border-line text-slate-300 hover:border-brand-light/40'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[12px] font-bold text-slate-400">ملاحظتك انت (مش بتظهر للعميل)</p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: اتكلمت معاه، جاي السبت يقيس العربية."
              className="min-h-[68px] w-full resize-none rounded-lg border border-line bg-[#0b1526] px-3 py-2 text-[13px] leading-6 text-white placeholder:text-slate-500 focus:border-brand-light focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                disabled={busy || note === (lead.agent_note || '')}
                onClick={() => onSaveNote(lead, note)}
                className="rounded-lg bg-brand px-3 py-1.5 text-[12px] font-bold text-white disabled:opacity-40"
              >
                حفظ الملاحظة
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDelete(lead)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 px-2.5 py-1.5 text-[12px] font-bold text-rose-300 hover:bg-rose-500/10"
              >
                <IconTrash className="h-3.5 w-3.5" />
                حذف
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default function Dashboard({ onLogout }) {
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('newest')
  const [openId, setOpenId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const rows = await listLeads()
      setLeads(rows)
    } catch (err) {
      setError(err.message || 'مش قادرين نجيب البيانات')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const counts = useMemo(() => {
    const c = { all: leads.length }
    STATUSES.forEach((s) => (c[s.key] = 0))
    leads.forEach((l) => {
      c[l.status] = (c[l.status] || 0) + 1
    })
    return c
  }, [leads])

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    let rows = leads.filter((l) => (filter === 'all' ? true : l.status === filter))
    if (term) {
      rows = rows.filter((l) =>
        [l.name, l.phone, normalizePhone(l.phone), l.car].filter(Boolean).some((v) => String(v).toLowerCase().includes(term))
      )
    }
    if (sort === 'appointment') {
      rows = [...rows].sort((a, b) => {
        if (!a.appointment_date) return 1
        if (!b.appointment_date) return -1
        return a.appointment_date.localeCompare(b.appointment_date)
      })
    }
    return rows
  }, [leads, filter, q, sort])

  async function setStatus(lead, status) {
    setBusy(true)
    try {
      await updateLead(lead.id, { status })
      setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, status } : l)))
      setToast('اتحدثت الحالة')
    } catch (err) {
      setToast(err.message || 'مش عارفين نحفظ')
    } finally {
      setBusy(false)
    }
  }

  async function saveNote(lead, note) {
    setBusy(true)
    try {
      await updateLead(lead.id, { agent_note: note })
      setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, agent_note: note } : l)))
      setToast('اتحفظت الملاحظة')
    } catch (err) {
      setToast(err.message || 'مش عارفين نحفظ')
    } finally {
      setBusy(false)
    }
  }

  async function removeLead(lead) {
    if (!window.confirm(`تحذف ${lead.name} نهائي؟`)) return
    setBusy(true)
    try {
      await deleteLead(lead.id)
      setLeads((ls) => ls.filter((l) => l.id !== lead.id))
      setToast('اتحذف')
    } catch (err) {
      setToast(err.message || 'مش عارفين نحذف')
    } finally {
      setBusy(false)
    }
  }

  async function copyFormLink() {
    const url = `${window.location.origin}${window.location.pathname}#/`
    try {
      await navigator.clipboard.writeText(url)
      setToast('اتنسخ رابط الفورم')
    } catch (e) {
      window.prompt('انسخ رابط الفورم:', url)
    }
  }

  async function logout() {
    await signOut()
    onLogout()
  }

  return (
    <div className="min-h-screen bg-ink pb-16">
      <header className="sticky top-0 z-20 border-b border-line bg-ink/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3">
          <Logo className="h-9 w-auto" alt="CAR POINT" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-extrabold text-white">لوحة العملاء</h1>
            <p className="text-[11px] text-slate-400">{leads.length} عميل · {counts.new || 0} جديد</p>
          </div>
          <button
            type="button"
            onClick={copyFormLink}
            title="انسخ رابط الفورم"
            className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-panel text-slate-300"
          >
            <IconLink className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={load}
            title="تحديث"
            className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-panel text-slate-300"
          >
            <IconRefresh className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={logout}
            title="خروج"
            className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-panel text-slate-300"
          >
            <IconLogout className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-4">
        {!isLive ? (
          <div className="mb-3 rounded-xl border border-line bg-panel px-3 py-2 text-[11px] leading-5 text-slate-400">
            <span className="font-bold text-amber-300">نسخة تجريبية:</span> العملاء محفوظين في المتصفح ده بس. أول ما نربط Supabase،
            نفس الشاشة بتقرأ من الداتابيز.
          </div>
        ) : null}

        <div className="mb-3 flex flex-wrap gap-2">
          <StatChip active={filter === 'all'} label="الكل" count={counts.all} onClick={() => setFilter('all')} />
          {STATUSES.map((s) => (
            <StatChip
              key={s.key}
              active={filter === s.key}
              label={s.label}
              count={counts[s.key] || 0}
              dot={s.dot}
              onClick={() => setFilter(s.key)}
            />
          ))}
        </div>

        <div className="mb-4 flex gap-2">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="دور بالاسم أو الرقم أو العربية"
              className="h-11 w-full rounded-xl border border-line bg-panel pr-9 pl-3 text-[14px] text-white placeholder:text-slate-500 focus:border-brand-light focus:outline-none"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ('')}
                className="absolute left-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-slate-500 hover:text-white"
              >
                <IconClose className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-11 rounded-xl border border-line bg-panel px-2 text-[13px] font-semibold text-slate-200 focus:border-brand-light focus:outline-none"
          >
            <option value="newest">الأحدث</option>
            <option value="appointment">أقرب معاد</option>
          </select>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[13px] text-rose-300">{error}</div>
        ) : null}

        {loading ? (
          <div className="grid place-items-center py-16 text-slate-400">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-white" />
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-2xl border border-line bg-panel/70 px-4 py-14 text-center">
            <p className="text-[15px] font-bold text-white">{leads.length === 0 ? 'مفيش عملاء لسه' : 'مفيش نتايج للفلتر ده'}</p>
            <p className="mt-1 text-[13px] text-slate-400">
              {leads.length === 0 ? 'ابعت رابط الفورم على فيسبوك، وأول ما حد يملى هيظهر هنا.' : 'جرب تشيل الفلتر أو تغير كلمة البحث.'}
            </p>
            {leads.length === 0 ? (
              <button
                type="button"
                onClick={copyFormLink}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-[13px] font-bold text-white"
              >
                <IconLink className="h-4 w-4" />
                انسخ رابط الفورم
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {visible.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                open={openId === lead.id}
                busy={busy}
                onToggle={() => setOpenId(openId === lead.id ? null : lead.id)}
                onStatus={setStatus}
                onSaveNote={saveNote}
                onDelete={removeLead}
              />
            ))}
          </div>
        )}
      </main>

      {toast ? (
        <div className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-line bg-[#0d1a30] px-4 py-2 text-[13px] font-bold text-white shadow-xl">
          {toast}
        </div>
      ) : null}
    </div>
  )
}
