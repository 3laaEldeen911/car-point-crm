import { useCallback, useEffect, useMemo, useState } from 'react'
import { listLeads, updateLead, deleteLead, isLive, signOut } from '../lib/db'
import Team from './Team'
import SetPassword from './SetPassword'
import { STATUSES, statusInfo, telHref, whatsappHref, formatWhen, formatRowWhen, timeAgo, normalizePhone } from '../lib/format'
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
  IconBack,
  IconDownload,
  IconKey,
  IconMore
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

// One row in the header's overflow menu.
function MenuRow({ icon, label, onClick }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center gap-3 border-b border-line/60 px-3.5 py-3 text-start text-[13.5px] font-bold text-body last:border-b-0 active:bg-raise"
    >
      <span className="text-muted">{icon}</span>
      {label}
    </button>
  )
}

// Long mixed Arabic/Latin text clips badly under CSS ellipsis: the cut can land
// inside a Latin run and the line reads backwards. Trim at a word boundary
// first, in the text's own direction, and let CSS only be the safety net.
function shorten(text, max = 15) {
  const t = String(text || '').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return (space > 8 ? cut.slice(0, space) : cut).trim() + '…'
}

function LeadRow({ lead, onOpen, busy, canDelete }) {
  const { t, lang } = usePrefs()
  const s = statusInfo(lead.status)
  const when = formatRowWhen(lead, lang)
  const tel = telHref(lead.phone)

  return (
    <div className="flex items-center gap-2 rounded-xl border border-line bg-panel py-2.5 pe-2 ps-3">
      <button
        type="button"
        onClick={() => onOpen(lead)}
        className="min-w-0 flex-1 text-start"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[15px] font-bold leading-6 text-strong" dir="auto">{lead.name}</span>
          <span className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold leading-4 ${s.chip}`}>
            {t('status.' + s.key)}
          </span>
        </span>
        <span className="flex min-w-0 items-center gap-1 text-[11.5px] leading-5 text-muted">
          {lead.car ? <span className="truncate" dir="auto">{shorten(lead.car)}</span> : null}
          {lead.car && when ? <span className="shrink-0">·</span> : null}
          {when ? <span className="shrink-0" dir="auto">{when}</span> : null}
          {!lead.car && !when ? <span className="truncate">{t('dash.noMeta')}</span> : null}
        </span>
      </button>

      <a
        href={tel || '#'}
        aria-label={t('dash.call')}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-brand-light/40 bg-brand/15 text-brand-light"
      >
        <IconPhone className="h-4 w-4" />
      </a>
    </div>
  )
}

function LeadSheet({ lead, onClose, onStatus, onSaveNote, onDelete, busy, canDelete }) {
  const { t, lang } = usePrefs()
  const [note, setNote] = useState(lead.agent_note || '')
  useEffect(() => setNote(lead.agent_note || ''), [lead])

  const s = statusInfo(lead.status)
  const tel = telHref(lead.phone)
  const wa = whatsappHref(lead.phone, t('dash.waGreeting', { name: lead.name }))
  const when = formatWhen(lead, lang)

  return (
    <div className="fixed inset-0 z-40 bg-bg/95 backdrop-blur-sm sm:grid sm:place-items-center sm:p-6">
      <div className="flex h-full w-full flex-col bg-panel sm:h-auto sm:max-h-[85vh] sm:max-w-md sm:rounded-3xl sm:border sm:border-line sm:shadow-2xl">
        <div className="flex items-start gap-2 border-b border-line px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-extrabold text-strong" dir="auto">{lead.name}</h2>
            <p className="mt-0.5 text-[12px] text-muted">{timeAgo(lead.created_at, lang)}</p>
          </div>
          <span className={`shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold ${s.chip}`}>{t('status.' + s.key)}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dash.close')}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-raise text-body"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3">
          <dl className="space-y-2 text-[13px]">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-sunken px-3 py-2">
              <dt className="shrink-0 text-muted">{t('form.phone')}</dt>
              <dd dir="ltr" className="font-bold text-strong">{normalizePhone(lead.phone)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-sunken px-3 py-2">
              <dt className="shrink-0 text-muted">{t('form.car')}</dt>
              <dd className="min-w-0 text-end font-semibold leading-6 text-strong" dir="auto">{lead.car || '—'}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-sunken px-3 py-2">
              <dt className="shrink-0 text-muted">{t('form.when')}</dt>
              <dd className="min-w-0 text-end font-semibold leading-6 text-strong">{when || '—'}</dd>
            </div>
          </dl>

          {lead.notes ? (
            <p className="mt-3 rounded-xl bg-raise px-3 py-2 text-[13px] leading-6 text-body">{lead.notes}</p>
          ) : null}

          <div className="mt-4 grid grid-cols-2 gap-2">
            <a href={tel || '#'} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-brand-light to-brand text-[14px] font-bold text-white">
              <IconPhone className="h-4 w-4" />
              {t('dash.call')}
            </a>
            <a href={wa || '#'} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-xl border border-ok/35 bg-ok/10 text-[14px] font-bold text-ok">
              <IconWhatsapp className="h-4 w-4" />
              {t('dash.whatsapp')}
            </a>
          </div>

          <p className="mb-2 mt-4 text-[12px] font-bold text-muted">{t('dash.changeStatus')}</p>
          <div className="flex flex-wrap gap-2">
            {STATUSES.map((st) => (
              <button
                key={st.key}
                type="button"
                disabled={busy || lead.status === st.key}
                onClick={() => onStatus(lead, st.key)}
                className={`min-h-[44px] rounded-lg border px-3 text-[12px] font-bold transition disabled:opacity-100 ${
                  lead.status === st.key ? st.chip : 'border-line text-body'
                }`}
              >
                {t('status.' + st.key)}
              </button>
            ))}
          </div>

          <p className="mb-2 mt-4 text-[12px] font-bold text-muted">{t('dash.noteLabel')}</p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('dash.notePh')}
            className="min-h-[80px] w-full resize-none rounded-lg border border-line bg-sunken px-3 py-2 text-[13px] leading-6 text-strong placeholder:text-dim focus:border-brand-light focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between gap-2 pb-2">
            <button
              type="button"
              disabled={busy || note === (lead.agent_note || '')}
              onClick={() => onSaveNote(lead, note)}
              className="min-h-[44px] rounded-lg bg-brand px-4 text-[12px] font-bold text-white disabled:opacity-40"
            >
              {t('dash.saveNote')}
            </button>
            {canDelete ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onDelete(lead)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-danger/30 px-3 text-[12px] font-bold text-danger"
              >
                <IconTrash className="h-3.5 w-3.5" />
                {t('dash.delete')}
              </button>
            ) : null}
          </div>
        </div>
      </div>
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
  const [sheet, setSheet] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [pwOpen, setPwOpen] = useState(false)
  const [menu, setMenu] = useState(false)

  // fresh: true when the person pressed refresh, so the list is fetched again
  // rather than reusing the one the sign-in check already started.
  // The header menu closes on Escape as well as on a tap outside.
  useEffect(() => {
    if (!menu) return
    const onKey = (e) => {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  const load = useCallback(async (fresh = false) => {
    setLoading(true)
    setError('')
    try {
      const rows = await listLeads({ fresh })
      setLeads(rows)
    } catch (err) {
      setError(/fetch|network|load failed/i.test(String(err && err.message)) ? t('dash.loadError') : err.message || t('dash.loadError'))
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
    if (!window.confirm(t('dash.deleteConfirm', { name: lead.name }))) return false
    setBusy(true)
    try {
      await deleteLead(lead.id)
      setLeads((ls) => ls.filter((l) => l.id !== lead.id))
      setToast(t('dash.deleted'))
      return true
    } catch (err) {
      setToast(err.message || t('dash.deleteError'))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function copyFormLink() {
    // #/form, not the root: the root is the storefront now.
    const url = `${window.location.origin}${window.location.pathname}#/form`
    try {
      await navigator.clipboard.writeText(url)
      setToast(t('dash.copied'))
    } catch (e) {
      window.prompt(t('dash.promptCopy'), url)
    }
  }

  // CSV of exactly what is on screen, with a BOM so Excel opens Arabic correctly.
  function exportCsv() {
    const head = ['name', 'phone', 'car', 'appointment_date', 'appointment_time', 'status', 'notes', 'agent_note', 'created_at']
    const cell = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'
    const lines = [head.join(',')]
    visible.forEach((l) => lines.push(head.map((k) => cell(l[k])).join(',')))
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'carpoint-leads-' + new Date().toISOString().slice(0, 10) + '.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setToast(t('dash.exported'))
  }

  async function logout() {
    await signOut()
    onLogout()
  }

  return (
    <div className="min-h-screen bg-bg pb-16">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-1.5 px-3.5 py-3">
          {view === 'team' ? (
            <button
              type="button"
              onClick={() => setView('leads')}
              title={t('team.back')}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-panel text-body"
            >
              <IconBack className="h-4 w-4 rtl:-scale-x-100" />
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
          {/* On the team screen the back arrow already returns to the leads, so
              the toggle is not drawn twice: that is what keeps the longer team
              title whole on a 360 screen. */}
          {isAdmin && view !== 'team' ? (
            <button
              type="button"
              onClick={() => setView('team')}
              title={t('dash.team')}
              className={`grid h-11 w-11 place-items-center rounded-xl border text-body ${
                view === 'team' ? 'border-brand-light/60 bg-brand/15 text-strong' : 'border-line bg-panel'
              }`}
            >
              <IconUsers className="h-4 w-4" />
            </button>
          ) : null}
          {/* Everything secondary lives behind this button, so the title
              keeps its room at 360 and the header stays on one row. */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenu((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menu}
              title={t('dash.more')}
              aria-label={t('dash.more')}
              className={`grid h-11 w-11 place-items-center rounded-xl border text-body ${
                menu ? 'border-brand-light/60 bg-brand/15 text-strong' : 'border-line bg-panel'
              }`}
            >
              <IconMore className="h-5 w-5" />
            </button>

            {menu ? (
              <>
                <button
                  type="button"
                  aria-hidden="true"
                  tabIndex={-1}
                  onClick={() => setMenu(false)}
                  className="fixed inset-0 z-30 cursor-default"
                />
                <div
                  role="menu"
                  className="card-shadow absolute end-0 top-[52px] z-40 w-56 overflow-hidden rounded-2xl border border-line bg-panel"
                >
                  {view === 'leads' ? (
                    <>
                      <MenuRow
                        icon={<IconLink className="h-4 w-4" />}
                        label={t('dash.copyLink')}
                        onClick={() => {
                          setMenu(false)
                          copyFormLink()
                        }}
                      />
                      <MenuRow
                        icon={<IconRefresh className="h-4 w-4" />}
                        label={t('dash.refresh')}
                        onClick={() => {
                          setMenu(false)
                          load(true)
                        }}
                      />
                    </>
                  ) : null}
                  <MenuRow
                    icon={<IconKey className="h-4 w-4" />}
                    label={t('acct.change')}
                    onClick={() => {
                      setMenu(false)
                      setPwOpen(true)
                    }}
                  />
                  <MenuRow
                    icon={<IconLogout className="h-4 w-4" />}
                    label={t('dash.logout')}
                    onClick={() => {
                      setMenu(false)
                      logout()
                    }}
                  />
                </div>
              </>
            ) : null}
          </div>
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

        <div className="sticky top-[60px] z-10 -mx-4 mb-2 bg-bg/95 px-4 pb-2 pt-2 backdrop-blur">
        <div className="relative -mx-4 mb-2">
        <div className="flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
          <button
            type="button"
            onClick={exportCsv}
            title={t('dash.export')}
            className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-line bg-panel px-3 text-[13px] font-bold text-body"
          >
            <IconDownload className="h-4 w-4" />
            <span className="sm:hidden">{t('dash.export')}</span>
          </button>
        </div>
        {/* The row scrolls sideways; the fade is what says so. */}
        <div className="chip-fade pointer-events-none absolute inset-y-0 end-0 w-12" />
        </div>

        <div className="mb-3 flex gap-2">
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
            className="h-11 w-[116px] shrink-0 rounded-xl border border-line bg-panel px-2 text-[12.5px] font-semibold text-strong focus:border-brand-light focus:outline-none sm:w-[150px]"
          >
            <option value="newest">{t('dash.sortNewest')}</option>
            <option value="appointment">{t('dash.sortAppointment')}</option>
          </select>
        </div>
        </div>

        {error && leads.length > 0 ? (
          <div className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">{error}</div>
        ) : null}

        {loading ? (
          <div className="grid place-items-center py-16 text-muted">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand-light" />
          </div>
        ) : visible.length === 0 ? (
          error ? (
            <div className="card-shadow rounded-2xl border border-danger/30 bg-panel px-4 py-12 text-center">
              <p className="text-[15px] font-bold text-danger">{t('dash.loadError')}</p>
              <p className="mt-1 text-[13px] leading-6 text-muted">{t('dash.loadErrorBody')}</p>
              <button
                type="button"
                onClick={load}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-[13px] font-bold text-white"
              >
                <IconRefresh className="h-4 w-4" />
                {t('dash.retry')}
              </button>
            </div>
          ) : (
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
          )
        ) : (
          <div className="space-y-2 pb-6">
            {visible.map((lead) => (
              <LeadRow key={lead.id} lead={lead} onOpen={setSheet} busy={busy} canDelete={isAdmin} />
            ))}
          </div>
        )}
          </>
        )}
      </main>

      {sheet ? (
        <LeadSheet
          lead={leads.find((l) => l.id === sheet.id) || sheet}
          onClose={() => setSheet(null)}
          onStatus={setStatus}
          onSaveNote={saveNote}
          onDelete={async (l) => {
            const ok = await removeLead(l)
            if (ok) setSheet(null)
          }}
          busy={busy}
          canDelete={isAdmin}
        />
      ) : null}

      {pwOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-3 sm:items-center"
          onClick={() => setPwOpen(false)}
        >
          <div className="w-full max-w-[400px]" onClick={(e) => e.stopPropagation()}>
            <SetPassword mode="change" inline onDone={() => setPwOpen(false)} />
          </div>
        </div>
      ) : null}

      {/* Centred by layout, not by a translate: in Arabic the page is RTL, and
          a -translate-x-1/2 on a start-1/2 element pushed the box half off the
          left edge. A full-width row with px gutters stays inside the viewport
          in both directions, and a long message wraps instead of running out. */}
      {toast ? (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 z-30 flex justify-center px-3"
          style={{ bottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
        >
          <div className="max-w-full rounded-xl border border-line bg-panel px-4 py-2 text-center text-[13px] font-bold text-strong shadow-xl [overflow-wrap:anywhere]">
            {toast}
          </div>
        </div>
      ) : null}
    </div>
  )
}
