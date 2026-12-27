import { useCallback, useEffect, useState } from 'react'
import LeadForm from './pages/LeadForm'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import { getSession } from './lib/db'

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
    <div className="grid min-h-screen place-items-center bg-ink">
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-white/20 border-t-white" />
    </div>
  )
}

export default function App() {
  const route = useHashRoute()
  const [session, setSession] = useState(undefined)

  const refresh = useCallback(() => {
    getSession().then((s) => setSession(s || null))
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh, route])

  if (route === '/dashboard') {
    if (session === undefined) return <Splash />
    if (!session) return <Login onDone={refresh} />
    return <Dashboard onLogout={() => setSession(null)} />
  }

  if (route === '/login') return <Login onDone={refresh} />

  return <LeadForm />
}
