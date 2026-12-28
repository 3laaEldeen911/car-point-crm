// Helpers shared by the form and the dashboard. Dates and times follow the
// interface language, with Latin digits in both.

const LOCALE = { ar: 'ar-EG-u-nu-latn', en: 'en-GB' }

function loc(lang) {
  return LOCALE[lang] || LOCALE.ar
}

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

export function telHref(raw) {
  const p = normalizePhone(raw)
  return p ? `tel:+20${p.replace(/^0/, '')}` : ''
}

export function whatsappHref(raw, text) {
  const p = normalizePhone(raw)
  if (!p) return ''
  const num = '20' + p.replace(/^0/, '')
  const q = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${num}${q}`
}

export function formatDate(value, lang = 'ar') {
  if (!value) return ''
  const [y, m, d] = String(value).split('-').map(Number)
  if (!y || !m || !d) return value
  return new Intl.DateTimeFormat(loc(lang), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(y, m - 1, d))
}

export function formatDateNumeric(value) {
  if (!value) return ''
  const [y, m, d] = String(value).split('-')
  if (!y || !m || !d) return value
  return `${d}/${m}/${y}`
}

export function formatTime(value, lang = 'ar') {
  if (!value) return ''
  const [h, mi] = String(value).split(':').map(Number)
  if (Number.isNaN(h)) return value
  return new Intl.DateTimeFormat(loc(lang), {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(new Date(2000, 0, 1, h, mi || 0))
}

export function formatWhen(lead, lang = 'ar') {
  if (!lead.appointment_date) return ''
  const d = formatDate(lead.appointment_date, lang)
  return lead.appointment_time ? `${d} — ${formatTime(lead.appointment_time, lang)}` : d
}

// Compact form for the lead cards, so the line never wraps on a phone.
export function formatWhenShort(lead, lang = 'ar') {
  if (!lead.appointment_date) return ''
  const [y, m, d] = String(lead.appointment_date).split('-').map(Number)
  if (!y || !m || !d) return ''
  const day = new Intl.DateTimeFormat(loc(lang), { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(y, m - 1, d)
  )
  return lead.appointment_time ? `${day} · ${formatTime(lead.appointment_time, lang)}` : day
}

export function timeAgo(iso, lang = 'ar') {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.round(diff / 60000)
  if (min < 1) return lang === 'en' ? 'just now' : 'دلوقتي'
  if (min < 60) return lang === 'en' ? `${min} min ago` : `من ${min} دقيقة`
  const hr = Math.round(min / 60)
  if (hr < 24) return lang === 'en' ? `${hr}h ago` : `من ${hr} ساعة`
  const day = Math.round(hr / 24)
  if (day === 1) return lang === 'en' ? 'yesterday' : 'امبارح'
  if (day < 30) return lang === 'en' ? `${day} days ago` : `من ${day} يوم`
  return new Intl.DateTimeFormat(loc(lang), { day: 'numeric', month: 'short' }).format(new Date(iso))
}

// Status keys; the label comes from i18n, the chip class from index.css.
export const STATUSES = [
  { key: 'new', dot: 'bg-sky-500', chip: 'chip-new' },
  { key: 'contacted', dot: 'bg-amber-500', chip: 'chip-contacted' },
  { key: 'interested', dot: 'bg-violet-500', chip: 'chip-interested' },
  { key: 'won', dot: 'bg-emerald-500', chip: 'chip-won' },
  { key: 'lost', dot: 'bg-slate-400', chip: 'chip-lost' }
]

export function statusInfo(key) {
  return STATUSES.find((s) => s.key === key) || STATUSES[0]
}

// Compact appointment for a list row: day + short month + time, no year and no
// weekday, so the whole line fits on a phone without an ellipsis.
export function formatRowWhen(lead, lang = 'ar') {
  const d = lead && lead.appointment_date
  const t = lead && lead.appointment_time
  if (!d && !t) return ''
  let day = ''
  if (d) {
    const [y, m, dd] = String(d).split('-').map(Number)
    if (y && m && dd) {
      day = new Intl.DateTimeFormat(loc(lang), { day: 'numeric', month: 'short' }).format(new Date(y, m - 1, dd))
    }
  }
  return [day, formatTime(t, lang)].filter(Boolean).join(' · ')
}
