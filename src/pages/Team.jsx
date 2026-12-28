import { useCallback, useEffect, useState } from 'react'
import { listTeam, inviteMember, updateMember, removeMember, isLive } from '../lib/db'
import { usePrefs } from '../lib/prefs'
import { IconPlus, IconTrash, IconShield } from '../components/Icons'

const STATUS_CHIP = {
  active: 'border-ok/35 bg-ok/10 text-ok',
  pending: 'border-warn/35 bg-warn/10 text-warn',
  invited: 'border-brand-light/40 bg-brand/10 text-brand-light',
  revoked: 'border-danger/30 bg-danger/10 text-danger'
}

function StatusChip({ status }) {
  const { t } = usePrefs()
  const cls = STATUS_CHIP[status] || STATUS_CHIP.invited
  return (
    <span className={`shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold ${cls}`}>
      {t('team.status' + status.charAt(0).toUpperCase() + status.slice(1))}
    </span>
  )
}

function MemberRow({ row, isMe, busy, onPatch, onRemove }) {
  const { t } = usePrefs()
  const canEdit = !isMe && !busy

  return (
    <div className="card-shadow rounded-2xl border border-line bg-panel p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p dir="ltr" className="truncate text-start text-[14px] font-bold text-strong">
            {row.email}
          </p>
          <p className="mt-0.5 truncate text-[12px] text-muted">
            {row.full_name || '—'}
            {isMe ? <span className="ms-1 text-brand-light">· {t('team.you')}</span> : null}
          </p>
        </div>
        <StatusChip status={row.status} />
      </div>

      {isMe ? (
        <p className="mt-2 text-[11px] text-dim">{t('team.selfNote')}</p>
      ) : (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <select
            value={row.role}
            disabled={!canEdit}
            onChange={(e) => onPatch(row, { role: e.target.value })}
            className="h-9 rounded-lg border border-line bg-sunken px-2 text-[12px] font-semibold text-strong focus:border-brand-light focus:outline-none disabled:opacity-50"
          >
            <option value="member">{t('team.roleMember')}</option>
            <option value="admin">{t('team.roleAdmin')}</option>
          </select>

          {row.status === 'pending' || row.status === 'invited' ? (
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => onPatch(row, { status: 'active' })}
              className="h-9 rounded-lg border border-ok/35 bg-ok/10 px-3 text-[12px] font-bold text-ok disabled:opacity-50"
            >
              {t('team.approve')}
            </button>
          ) : null}

          {row.status === 'active' ? (
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => onPatch(row, { status: 'revoked' }, true)}
              className="h-9 rounded-lg border border-warn/35 bg-warn/10 px-3 text-[12px] font-bold text-warn disabled:opacity-50"
            >
              {t('team.revoke')}
            </button>
          ) : null}

          {row.status === 'revoked' ? (
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => onPatch(row, { status: 'active' })}
              className="h-9 rounded-lg border border-ok/35 bg-ok/10 px-3 text-[12px] font-bold text-ok disabled:opacity-50"
            >
              {t('team.restore')}
            </button>
          ) : null}

          <button
            type="button"
            disabled={!canEdit}
            onClick={() => onRemove(row)}
            title={t('team.remove')}
            className="ms-auto inline-flex h-9 items-center gap-1 rounded-lg border border-danger/30 px-2.5 text-[12px] font-bold text-danger disabled:opacity-50"
          >
            <IconTrash className="h-3.5 w-3.5" />
            {t('team.remove')}
          </button>
        </div>
      )}
    </div>
  )
}

export default function Team({ me, onToast }) {
  const { t } = usePrefs()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [busy, setBusy] = useState(false)

  const myEmail = String(me?.email || '').toLowerCase()

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setRows(await listTeam())
    } catch (err) {
      setError(err.message || t('team.error'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  async function add(e) {
    e.preventDefault()
    const value = email.trim().toLowerCase()
    if (!value) return
    setBusy(true)
    try {
      await inviteMember(value, role)
      setEmail('')
      setRole('member')
      await load()
      onToast(t('team.added'))
    } catch (err) {
      onToast(err.message === 'duplicate' ? t('team.duplicate') : err.message || t('team.error'))
    } finally {
      setBusy(false)
    }
  }

  async function patch(row, changes, askFirst) {
    if (askFirst && !window.confirm(t('team.confirmRevoke', { email: row.email }))) return
    setBusy(true)
    try {
      await updateMember(row.id, changes)
      setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, ...changes } : r)))
      onToast(t('team.updated'))
    } catch (err) {
      onToast(/last admin/i.test(err.message || '') ? t('team.lastAdmin') : err.message || t('team.error'))
    } finally {
      setBusy(false)
    }
  }

  async function remove(row) {
    if (!window.confirm(t('team.confirmRemove', { email: row.email }))) return
    setBusy(true)
    try {
      await removeMember(row.id)
      setRows((rs) => rs.filter((r) => r.id !== row.id))
      onToast(t('team.removed'))
    } catch (err) {
      onToast(/last admin/i.test(err.message || '') ? t('team.lastAdmin') : err.message || t('team.error'))
    } finally {
      setBusy(false)
    }
  }

  const pending = rows.filter((r) => r.status === 'pending')
  const rest = rows.filter((r) => r.status !== 'pending')

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[17px] font-extrabold text-strong">{t('team.title')}</h2>
        <p className="mt-1 text-[12px] leading-6 text-muted">{t('team.subtitle')}</p>
      </div>

      <form onSubmit={add} className="card-shadow rounded-2xl border border-line bg-panel p-3">
        <label className="block text-[12px] font-bold text-muted">{t('team.add')}</label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('team.emailPh')}
            required
            className="field-box h-11 w-full flex-1 rounded-lg px-3 text-[14px] font-semibold text-fieldtext placeholder:text-fieldph focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/40"
          />
          <div className="flex gap-2">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-11 flex-1 rounded-lg border border-line bg-sunken px-2 text-[13px] font-semibold text-strong focus:border-brand-light focus:outline-none sm:w-[120px] sm:flex-none"
            >
              <option value="member">{t('team.roleMember')}</option>
              <option value="admin">{t('team.roleAdmin')}</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-brand-light to-brand px-4 text-[13px] font-extrabold text-white disabled:opacity-60"
            >
              <IconPlus className="h-4 w-4" />
              {t('team.add')}
            </button>
          </div>
        </div>
        <p className="mt-2 text-[11px] leading-5 text-dim">{t('team.hint')}</p>
        {!isLive ? <p className="mt-1 text-[11px] leading-5 text-warn">{t('team.googleNote')}</p> : null}
      </form>

      {error ? (
        <div className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">{error}</div>
      ) : null}

      {loading ? (
        <div className="grid place-items-center py-10 text-muted">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand-light" />
        </div>
      ) : (
        <>
          {pending.length ? (
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-bold text-warn">
                <IconShield className="h-4 w-4" />
                {t('team.pendingTitle')}
              </h3>
              <div className="space-y-2">
                {pending.map((row) => (
                  <MemberRow
                    key={row.id}
                    row={row}
                    isMe={String(row.email).toLowerCase() === myEmail}
                    busy={busy}
                    onPatch={patch}
                    onRemove={remove}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <h3 className="mb-2 text-[12px] font-bold text-muted">{t('team.listTitle')}</h3>
            {rest.length === 0 ? (
              <p className="rounded-xl border border-line bg-panel px-3 py-6 text-center text-[13px] text-muted">
                {t('team.empty')}
              </p>
            ) : (
              <div className="space-y-2">
                {rest.map((row) => (
                  <MemberRow
                    key={row.id}
                    row={row}
                    isMe={String(row.email).toLowerCase() === myEmail}
                    busy={busy}
                    onPatch={patch}
                    onRemove={remove}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
