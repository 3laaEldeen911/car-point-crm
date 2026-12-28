// Inline icons so the site has no icon dependency.
const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round'
}

export function IconUser(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M20 21a8 8 0 1 0-16 0" />
      <circle cx="12" cy="8" r="4" />
    </svg>
  )
}

export function IconPhone(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M6.6 3.5h-2A1.6 1.6 0 0 0 3 5.2C3 13 11 21 18.8 21a1.6 1.6 0 0 0 1.7-1.6v-2a1.6 1.6 0 0 0-1.3-1.6l-2.2-.5a1.6 1.6 0 0 0-1.6.6l-.8 1a13 13 0 0 1-5-5l1-.8a1.6 1.6 0 0 0 .6-1.6l-.5-2.2a1.6 1.6 0 0 0-1.6-1.3Z" />
    </svg>
  )
}

export function IconCar(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M4 16v-3.2a2 2 0 0 1 .3-1l1.6-2.7A2 2 0 0 1 7.6 8h8.8a2 2 0 0 1 1.7 1.1l1.6 2.7a2 2 0 0 1 .3 1V16" />
      <path d="M3 16h18" />
      <circle cx="7" cy="17.5" r="1.6" />
      <circle cx="17" cy="17.5" r="1.6" />
      <path d="M6.5 12h11" />
    </svg>
  )
}

export function IconCalendar(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
      <path d="M7.5 13.5h.01M12 13.5h.01M16.5 13.5h.01M7.5 16.5h.01M12 16.5h.01" />
    </svg>
  )
}

export function IconClock(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  )
}

export function IconNote(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
      <path d="M9 3.5h6v3H9z" />
      <path d="M8.5 11h7M8.5 14.5h7M8.5 18h4" />
    </svg>
  )
}

export function IconCheck(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  )
}

export function IconArrowStart(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  )
}

export function IconWhatsapp(p) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
      <path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.86.5 3.6 1.4 5.1L2 22l5.2-1.55a9.8 9.8 0 0 0 4.84 1.26c5.44 0 9.84-4.4 9.84-9.84S17.48 2 12.04 2Zm0 17.9a8 8 0 0 1-4.2-1.2l-.3-.18-3.1.92.93-3.02-.2-.31a8.05 8.05 0 1 1 6.87 3.8Zm4.5-5.9c-.24-.12-1.45-.72-1.68-.8-.23-.09-.4-.13-.56.12-.17.24-.65.8-.8.96-.14.17-.29.19-.53.07-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.25-.02-.38.1-.5.11-.11.25-.29.37-.43.12-.15.16-.25.24-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.25-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.12 3.64.58.25 1.03.4 1.38.51.58.19 1.11.16 1.53.1.46-.07 1.45-.6 1.66-1.17.2-.57.2-1.06.14-1.16-.06-.1-.23-.16-.47-.28Z" />
    </svg>
  )
}

export function IconLogout(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H15" />
      <path d="M10 8l-4 4 4 4M6 12h9" />
    </svg>
  )
}

export function IconSearch(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  )
}

export function IconRefresh(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4.5V11h-6.2" />
    </svg>
  )
}

export function IconClose(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

export function IconLink(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5l-1 1" />
      <path d="M13.5 10.5a3.5 3.5 0 0 0-5 0L6 13a3.5 3.5 0 0 0 5 5l1-1" />
    </svg>
  )
}

export function IconTrash(p) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M4.5 7h15M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
      <path d="M6.5 7l.8 11a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9L17.5 7" />
    </svg>
  )
}

export function IconUsers(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M16 19v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V19" />
      <circle cx="9" cy="7" r="3.2" />
      <path d="M17 4.2a3.2 3.2 0 0 1 0 6.2M22 19v-1.5a4 4 0 0 0-3-3.87" />
    </svg>
  )
}

export function IconPlus(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function IconBack(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  )
}

export function IconShield(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6l7-3Z" />
      <path d="M9.2 12l2 2 3.6-3.8" />
    </svg>
  )
}

export function IconDownload(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
    </svg>
  )
}

export function IconKey(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="8" cy="12" r="3.6" />
      <path d="M11.6 12H21M17.4 12v3.2M20 12v2.2" />
    </svg>
  )
}


export function IconLock(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="4.5" y="10.5" width="15" height="9.5" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <circle cx="12" cy="15.2" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function IconMore(p) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="12" r="1.7" />
    </svg>
  )
}
