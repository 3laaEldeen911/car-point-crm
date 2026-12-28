import { useCallback, useEffect, useMemo, useState } from 'react'
import { listLeads, updateLead, deleteLead, isLive, signOut } from '../lib/db'
import Team from './Team'
import { STATUSES, statusInfo, telHref, whatsappHref, formatWhenShort, timeAgo, normalizePhone } from '../lib/format'
import { usePrefs } from '../lib/prefs'
import Logo from '../components/Logo'
import PrefsToggles from '../components/PrefsToggles'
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
  IconClose,
  IconUsers,
  IconBack
} from '../components/Icons'

function StatChip({ active, label, count, dot, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-[13px] font-bold transition ${
        active
          ? 'border-brand-light/70 bg-brand/15 text-strong'
          : 'border-line bg-panel text-body hover:border-brand-light/40'
      }`}
    >
      {dot ? <span className={`h-2 w-2 rounded-full ${dot}`} /> : null}
      {label}
      <span className={`rounded-md px-1.5 py-0.5 text-[11px] ${active ? 'bg-brand/20 text-strong' : 'bg-raise text-muted'}`}>
        {count}
      </span>
    </button>
  )
}

function LeadCard({ lead, open, onToggle, onStatus, onSaveNote, onDelete, busy, canDelete }) {
  const { t, lang } = usePrefs()
  const [note, setNote] = useState(lead.agent_note || '')
  useEffect(() => {
    setNote(lead.agent_note || '')
  }, [lead.agent_note])

  const s = statusInfo(lead.status)
  const when = formatWhenShort(lead, lang)
  const tel = telHref(lead.phone)
  const wa = whatsappHref(lead.phone, t('dash.waGreeting', { name: lead.name }))
  const overdue =
    lead.appointment_date && lead.status !== 'won' && lead.status !== 'lost'
      ? new Date(lead.appointment_date + 'T23:59:59') < new Date()
      : false

  return (
    <div className="card-shadow flex h-full flex-col rounded-2xl border border-line bg-panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[17px] font-extrabold text-strong">{lead.name}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
            {lead.car ? (
              <span className="inline-flex items-center gap-1">
                <IconCar className="h-4 w-4" />
                {lead.car}
              </span>
            ) : null}
            <span dir="ltr" className="inline-flex items-center gap-1 font-semibold text-body">
              <IconPhone className="h-3.5 w-3.5" />
              {normalizePhone(lead.phone)}
            </span>
          </div>
        </div>
        <span className={`shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold ${s.chip}`}>{t('status.' + s.key)}</span>
      </div>

      {when ? (
        <div
          className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-semibold ${
            overdue ? 'bg-warn/10 text-warn' : 'bg-raise text-body'
          }`}
        >
          <IconCalendar className="h-3.5 w-3.5" />
          {when}
          {overdue ? <span className="font-bold">· {t('dash.overdue')}</span> : null}
        </div>
      ) : null}

      {lead.notes ? <p className="mt-3 rounded-lg bg-raise px-3 py-2 text-[13px] leading-6 text-body">{lead.notes}</p> : null}

      <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
        <a
          href={tel || '#'}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-brand-light to-brand text-[14px] font-bold text-white"
        >
          <IconPhone className="h-4 w-4" />
          {t('dash.call')}
        </a>
        <a
          href={wa || '#'}
          target="_blank"
          rel="noreferrer"
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-ok/35 bg-ok/10 text-[14px] font-bold text-ok"
        >
          <IconWhatsapp className="h-4 w-4" />
          {t('dash.whatsapp')}
        </a>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="min-h-[44px] flex-1 rounded-xl border border-line bg-raise py-2 text-[13px] font-bold text-strong"
        >
          {open ? t('dash.close') : t('dash.manage')}
        </button>
        <span className="text-[11px] text-dim">{timeAgo(lead.created_at, lang)}</span>
      </div>

      {open ? (
        <div className="mt-3 space-y-3 rounded-xl border border-line bg-sunken p-3">
          <div>
            <p className="mb-2 text-[12px] font-bold text-muted">{t('dash.changeStatus')}</p>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((st) => (
                <button
                  key={st.key}
                  type="button"
                  disabled={busy || lead.status === st.key}
                  onClick={() => onStatus(lead, st.key)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[12px] font-bold transition disabled:opacity-100 ${
                    lead.status === st.key ? st.chip : 'border-line text-body hover:border-brand-light/40'
                  }`}
                >
                  {t('status.' + st.key)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[12px] font-bold text-muted">{t('dash.noteLabel')}</p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('dash.notePh')}
              className="min-h-[68px] w-full resize-none rounded-lg border border-line bg-panel px-3 py-2 text-[13px] leading-6 text-strong placeholder:text-dim focus:border-brand-light focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                disabled={busy || note === (lead.agent_note || '')}
                onClick={() => onSaveNote(lead, note)}
                className="rounded-lg bg-brand px-3 py-1.5 text-[12px] font-bold text-white disabled:opacity-40"
              >
                {t('dash.saveNote')}
              </button>
              {canDelete ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDelete(lead)}
                  className="inline-flex items-center gap-1 rounded-lg border border-danger/30 px-2.5 py-1.5 text-[12px] font-bold text-danger hover:bg-danger/10"
                >
                  <IconTrash className="h-3.5 w-3.5" />
                  {t('dash.delete')}
                </button>
              ) : (
                <span />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default function Dashboard({ me, onLogout }) {
  const { t, lang } = usePrefs()
  const isAdmin = me?.role === 'admin'
  const [view, setView] = useState('leads')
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
      setError(err.message || t('dash.loadError'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(timer)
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
      setToast(t('dash.statusSaved'))
    } catch (err) {
      setToast(err.message || t('dash.saveError'))
    } finally {
      setBusy(false)
    }
  }

  async function saveNote(lead, note) {
    setBusy(true)
    try {
      await updateLead(lead.id, { agent_note: note })
      setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, agent_note: note } : l)))
      setToast(t('dash.noteSaved'))
    } catch (err) {
      setToast(err.message || t('dash.saveError'))
    } finally {
      setBusy(false)
    }
  }

  async function removeLead(lead) {
    if (!window.confirm(t('dash.deleteConfirm', { name: lead.name }))) return
    setBusy(true)
    try {
      await deleteLead(lead.id)
      setLeads((ls) => ls.filter((l) => l.id !== lead.id))
      setToast(t('dash.deleted'))
    } catch (err) {
      setToast(err.message || t('dash.deleteError'))
    } finally {
      setBusy(false)
    }
  }

  async function copyFormLink() {
    const url = `${window.location.origin}${window.location.pathname}#/`
    try {
      await navigator.clipboard.writeText(url)
      setToast(t('dash.copied'))
    } catch (e) {
      window.prompt(t('dash.promptCopy'), url)
    }
  }

  async function logout() {
    await signOut()
    onLogout()
  }

  return (
    <div className="min-h-screen bg-bg pb-16">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3">
          {view === 'team' ? (
            <button
              type="button"
              onClick={() => setView('leads')}
              title={t('team.back')}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-panel text-body"
            >
              <IconBack className="h-4 w-4" />
            </button>
          ) : (
            <span className="hidden sm:inline-block"><Logo className="h-8 w-auto" alt="CAR POINT" /></span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-extrabold text-strong">
              {view === 'team' ? t('team.title') : t('dash.title')}
            </h1>
            {view === 'leads' ? (
              <p className="truncate text-[11px] text-muted">
                {leads.length} {t('dash.leads')} · {counts.new || 0} {t('dash.newCount')}
              </p>
            ) : null}
          </div>
          <PrefsToggles />
          {isAdmin ? (
            <button
              type="button"
              onClick={() => setView(view === 'team' ? 'leads' : 'team')}
              title={t('dash.team')}
              className={`grid h-11 w-11 place-items-center rounded-xl border text-body ${
                view === 'team' ? 'border-brand-light/60 bg-brand/15 text-strong' : 'border-line bg-panel'
              }`}
            >
              <IconUsers className="h-4 w-4" />
            </button>
          ) : null}
          {view === 'leads' ? (
            <>
              <button
                type="button"
                onClick={copyFormLink}
                title={t('dash.copyLink')}
                className="hidden h-11 w-11 place-items-center rounded-xl border border-line bg-panel text-body sm:grid"
              >
                <IconLink className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={load}
                title={t('dash.refresh')}
                className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-panel text-body"
              >
                <IconRefresh className="h-4 w-4" />
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={logout}
            title={t('dash.logout')}
            className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-panel text-body"
          >
            <IconLogout className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-4">
        {view === 'team' ? (
          <Team me={me} onToast={setToast} />
        ) : (
          <>
        {!isLive ? (
          <div className="mb-3 rounded-xl border border-line bg-panel px-3 py-2 text-[11px] leading-5 text-muted">
            <span className="font-bold text-warn">{t('dash.demoLabel')}</span> {t('dash.demo')}
          </div>
        ) : null}

        <div className="mb-3 flex flex-wrap gap-2">
          <StatChip active={filter === 'all'} label={t('status.all')} count={counts.all} onClick={() => setFilter('all')} />
          {STATUSES.map((s) => (
            <StatChip
              key={s.key}
              active={filter === s.key}
              label={t('status.' + s.key)}
              count={counts[s.key] || 0}
              dot={s.dot}
              onClick={() => setFilter(s.key)}
            />
          ))}
        </div>

        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('dash.search')}
              className="h-11 w-full rounded-xl border border-line bg-panel ps-9 pe-3 text-[14px] text-strong placeholder:text-dim focus:border-brand-light focus:outline-none"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ('')}
                className="absolute end-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-dim hover:text-strong"
              >
                <IconClose className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-11 w-[170px] self-start rounded-xl border border-line bg-panel px-2 text-[13px] font-semibold text-strong focus:border-brand-light focus:outline-none sm:w-[150px] sm:shrink-0"
          >
            <option value="newest">{t('dash.sortNewest')}</option>
            <option value="appointment">{t('dash.sortAppointment')}</option>
          </select>
        </div>

        {error ? (
          <div className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">{error}</div>
        ) : null}

        {loading ? (
          <div className="grid place-items-center py-16 text-muted">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand-light" />
          </div>
        ) : visible.length === 0 ? (
          <div className="card-shadow rounded-2xl border border-line bg-panel px-4 py-14 text-center">
            <p className="text-[15px] font-bold text-strong">
              {leads.length === 0 ? t('dash.emptyTitle') : t('dash.emptyFilterTitle')}
            </p>
            <p className="mt-1 text-[13px] text-muted">
              {leads.length === 0 ? t('dash.emptyBody') : t('dash.emptyFilterBody')}
            </p>
            {leads.length === 0 ? (
              <button
                type="button"
                onClick={copyFormLink}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-[13px] font-bold text-white"
              >
                <IconLink className="h-4 w-4" />
                {t('dash.copyLink')}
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
                canDelete={isAdmin}
              />
            ))}
          </div>
        )}
          </>
        )}
      </main>

      {toast ? (
        <div className="fixed start-1/2 z-30 -translate-x-1/2 rounded-xl border border-line bg-panel px-4 py-2 text-[13px] font-bold text-strong shadow-xl"
          style={{ bottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
          {toast}
        </div>
      ) : null}
    </div>
  )
}
