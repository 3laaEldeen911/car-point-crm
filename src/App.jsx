import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import Landing from './pages/Landing'
import Login from './pages/Login'
import NoAccess from './pages/NoAccess'

// The root page is the storefront: logo, one line, one button. The form lives
// behind its own link (#/form), so the page a visitor lands on does not open
// a form by itself, and its chunk is only downloaded by people who ask for it.
const LeadForm = lazy(() => import('./pages/LeadForm'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const SetPassword = lazy(() => import('./pages/SetPassword'))
import { client, forgetMe, getMe, takeAfterLogin } from './lib/db'
import { PrefsContext, applyPrefs, readPrefs, writePrefs } from './lib/prefs'
import { makeT } from './lib/i18n'

// Tiny hash router: the site is static on GitHub Pages, so hash routes never 404.
function useHashRoute() {
  const read = () => window.location.hash.replace(/^#/, '') || '/'
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onHash = () => {
      setRoute(read())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return route
}

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg">
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-brand-light" />
    </div>
  )
}

export default function App() {
  const route = useHashRoute()
  // undefined = still checking, null = signed out
  const [me, setMe] = useState(undefined)
  const [prefs, setPrefs] = useState(readPrefs)

  useEffect(() => {
    applyPrefs(prefs)
    writePrefs(prefs)
  }, [prefs])

  const t = useMemo(() => makeT(prefs.lang), [prefs.lang])
  const ctx = useMemo(
    () => ({ prefs, setPrefs, t, lang: prefs.lang, dir: prefs.lang === 'ar' ? 'rtl' : 'ltr' }),
    [prefs, t]
  )

  const refresh = useCallback(async (fresh = false) => {
    const res = await getMe({ fresh })
    setMe(res || null)
    return res
  }, [])

  // The customer form needs no session at all, so the check runs only on the
  // screens that do. getMe() itself shares one request between callers.
  const needsAuth = route === '/dashboard' || route === '/login' || route === '/set-password'

  useEffect(() => {
    if (needsAuth) refresh()
  }, [needsAuth, refresh])

  // The dashboard is its own chunk so the form never downloads it. Start it
  // as soon as the route is the dashboard, in parallel with the sign-in check,
  // instead of after it.
  useEffect(() => {
    if (route === '/dashboard') import('./pages/Dashboard')
  }, [route])

  // The Google redirect lands on the bare page URL, so the route the person
  // wanted before signing in is restored here.
  useEffect(() => {
    const after = takeAfterLogin()
    if (after && !window.location.hash) window.location.hash = after
  }, [])

  // Sign-in from another tab, the OAuth callback, or a token refresh. Only on
  // the screens that sign people in: the customer form never loads supabase-js
  // at all, so its first paint does not wait for it.
  useEffect(() => {
    if (!needsAuth) return
    let subscription = null
    let alive = true
    client().then((supabase) => {
      if (!supabase || !alive) return
      const { data } = supabase.auth.onAuthStateChange((event) => {
        // INITIAL_SESSION replays the session the mount check is already
        // fetching, and a token refresh does not change who the person is:
        // both would only repeat the same request.
        if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return
        forgetMe()
        refresh(true)
      })
      subscription = data.subscription
    })
    return () => {
      alive = false
      if (subscription) subscription.unsubscribe()
    }
  }, [needsAuth, refresh])

  // A recovery link lands on the bare URL, either with ?token_hash=... (our
  // template) or with the session tokens in the fragment (Supabase's own
  // verify endpoint). The router has to be pointed at the set-password screen,
  // and the tokens kept somewhere the hash rewrite cannot eat them.
  useEffect(() => {
    const hash = window.location.hash
    if (/[#&]access_token=/.test(hash)) {
      sessionStorage.setItem('carpoint.recovery', hash.replace(/^#/, ''))
    }
    const recovering =
      window.location.search.includes('token_hash=') || /[#&]access_token=/.test(hash) || /[#&]type=recovery/.test(hash)
    if (recovering && !hash.startsWith('#/set-password')) {
      window.location.hash = '#/set-password'
    }
  }, [])

  let screen
  if (route === '/set-password') {
    screen = <SetPassword mode="recovery" />
  } else if (route === '/dashboard' || route === '/login') {
    if (me === undefined) screen = <Splash />
    else if (!me) screen = <Login onDone={() => refresh(true)} />
    else if (me.profile?.status === 'active') screen = <Dashboard me={me.profile} onLogout={() => setMe(null)} />
    else screen = <NoAccess me={me} onDone={() => refresh(true)} />
  } else if (route === '/form') {
    screen = <LeadForm />
  } else {
    // Anything else, including the bare root and an old link that pointed at
    // it, gets the storefront with the button through to the form.
    screen = <Landing />
  }

  return (
    <PrefsContext.Provider value={ctx}>
      <Suspense fallback={<Splash />}>{screen}</Suspense>
    </PrefsContext.Provider>
  )
}
