import { createContext, useContext } from 'react'

// Language + theme, remembered across reloads.
const KEY = 'carpoint.prefs.v1'

export const DEFAULT_PREFS = { lang: 'ar', theme: 'dark' }

export function readPrefs() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw)
      return {
        lang: p.lang === 'en' ? 'en' : 'ar',
        theme: p.theme === 'light' ? 'light' : 'dark'
      }
    }
  } catch (e) {
    /* fall through to defaults */
  }
  return DEFAULT_PREFS
}

export function writePrefs(prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs))
  } catch (e) {
    /* private mode: the choice just won't survive a reload */
  }
}

// dir drives the whole layout: RTL for Arabic, LTR for English.
export function applyPrefs(prefs) {
  const html = document.documentElement
  html.lang = prefs.lang
  html.dir = prefs.lang === 'ar' ? 'rtl' : 'ltr'
  html.dataset.theme = prefs.theme
}

export const PrefsContext = createContext({
  prefs: DEFAULT_PREFS,
  setPrefs: () => {},
  t: (k) => k,
  lang: 'ar',
  dir: 'rtl'
})

export function usePrefs() {
  return useContext(PrefsContext)
}
