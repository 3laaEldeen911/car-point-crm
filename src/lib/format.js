// Small helpers shared by the form and the dashboard.

const AR = 'ar-EG-u-nu-latn'

export function normalizePhone(raw) {
  if (!raw) return ''
  let s = String(raw).replace(/[\s\-()]/g, '')
  if (s.startsWith('+20')) s = '0' + s.slice(3)
  if (s.startsWith('0020')) s = '0' + s.slice(4)
  if (s.startsWith('20') && s.length === 12) s = '0' + s.slice(2)
  return s
}

export function isValidEgyptPhone(raw) {
  return /^01[0125][0-9]{8}$/.test(normalizePhone(raw))
}

// tel: link that works from a phone
export function telHref(raw) {
  const p = normalizePhone(raw)
  return p ? `tel:+20${p.replace(/^0/, '')}` : ''
}

// wa.me needs the country code without +
export function whatsappHref(raw, text) {
  const p = normalizePhone(raw)
  if (!p) return ''
  const num = '20' + p.replace(/^0/, '')
  const q = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${num}${q}`
}

export function formatDate(value) {
  if (!value) return ''
  const [y, m, d] = String(value).split('-').map(Number)
  if (!y || !m || !d) return value
  return new Intl.DateTimeFormat(AR, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(y, m - 1, d))
}

export function formatDateShort(value) {
  if (!value) return ''
  const [y, m, d] = String(value).split('-').map(Number)
  if (!y || !m || !d) return value
  return new Intl.DateTimeFormat(AR, { day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d))
}

export function formatDateNumeric(value) {
  if (!value) return ''
  const [y, m, d] = String(value).split('-')
  if (!y || !m || !d) return value
  return `${d}/${m}/${y}`
}

export function formatTime(value) {
  if (!value) return ''
  const [h, mi] = String(value).split(':').map(Number)
  if (Number.isNaN(h)) return value
  return new Intl.DateTimeFormat(AR, { hour: 'numeric', minute: '2-digit', hour12: true }).format(
    new Date(2000, 0, 1, h, mi || 0)
  )
}

export function formatWhen(lead) {
  if (!lead.appointment_date) return ''
  const d = formatDate(lead.appointment_date)
  return lead.appointment_time ? `${d} — ${formatTime(lead.appointment_time)}` : d
}

export function timeAgo(iso) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.round(diff / 60000)
  if (min < 1) return 'دلوقتي'
  if (min < 60) return `من ${min} دقيقة`
  const hr = Math.round(min / 60)
  if (hr < 24) return `من ${hr} ساعة`
  const day = Math.round(hr / 24)
  if (day === 1) return 'امبارح'
  if (day < 30) return `من ${day} يوم`
  return new Intl.DateTimeFormat(AR, { day: 'numeric', month: 'short' }).format(new Date(iso))
}

export const STATUSES = [
  { key: 'new', label: 'جديد', dot: 'bg-sky-400', chip: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  { key: 'contacted', label: 'تم التواصل', dot: 'bg-amber-400', chip: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { key: 'interested', label: 'مهتم', dot: 'bg-violet-400', chip: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
  { key: 'won', label: 'تم البيع', dot: 'bg-emerald-400', chip: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  { key: 'lost', label: 'مش مهتم', dot: 'bg-slate-500', chip: 'bg-slate-500/15 text-slate-400 border-slate-500/30' }
]

export function statusInfo(key) {
  return STATUSES.find((s) => s.key === key) || STATUSES[0]
}
