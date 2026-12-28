/*
  One data layer for both modes.

  - Live: VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are set at build time
    (see .env.example). Everything goes to Supabase, and the dashboard sits
    behind Google sign-in plus the team_members table.
  - Demo: no keys yet, so leads and team live in this browser's localStorage
    and the dashboard opens as a labelled preview. Same functions, same
    shapes, so the dashboard code never branches.

  Only the anon key is ever used here. It is public by design: row level
  security in supabase/schema.sql is what keeps leads readable only by an
  active member of the team.
*/

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isLive = Boolean(url && anonKey)

/*
  supabase-js is about 40 KB of the bundle, and the customer form needs none of
  it until someone presses send. It is imported the first time anything asks
  for the client, then shared, so the form loads without it and the dashboard
  still gets one client.
*/
let clientPromise = null

export function client() {
  if (!isLive) return Promise.resolve(null)
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(url, anonKey, {
        auth: {
          // PKCE keeps the OAuth callback in the query string, so the hash
          // router (#/dashboard) is never overwritten by the token.
          flowType: 'pkce',
          detectSessionInUrl: true,
          persistSession: true
        }
      })
    )
  }
  return clientPromise
}

const LEADS_KEY = 'carpoint.leads.v1'
const SESSION_KEY = 'carpoint.session.v1'

/* ---------------------------------- demo ---------------------------------- */

function iso(offsetDays) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

// Sample leads for demo mode. Everything here is an obvious placeholder on
// purpose: no real-looking names or dialable numbers, so nobody mistakes the
// demo for real customers or calls one of them.
function demoSeed() {
  const now = Date.now()
  const at = (minsAgo) => new Date(now - minsAgo * 60000).toISOString()
  return [
    {
      id: 'demo-1',
      created_at: at(35),
      name: 'عميل تجريبي 1',
      phone: '01000000000',
      car: 'سيارة تجريبية 1',
      appointment_date: iso(2),
      appointment_time: '22:00',
      notes: 'ملاحظات تجريبية.',
      status: 'new',
      source: 'facebook',
      agent_note: ''
    },
    {
      id: 'demo-2',
      created_at: at(180),
      name: 'عميل تجريبي 2',
      phone: '01000000000',
      car: 'سيارة تجريبية 2',
      appointment_date: iso(1),
      appointment_time: '18:30',
      notes: 'ملاحظات تجريبية.',
      status: 'contacted',
      source: 'facebook',
      agent_note: 'ملاحظة تجريبية.'
    },
    {
      id: 'demo-3',
      created_at: at(60 * 26),
      name: 'عميل تجريبي 3',
      phone: '01000000000',
      car: 'سيارة تجريبية 3',
      appointment_date: iso(3),
      appointment_time: '12:00',
      notes: '',
      status: 'interested',
      source: 'facebook',
      agent_note: 'ملاحظة تجريبية.'
    },
    {
      id: 'demo-4',
      created_at: at(60 * 50),
      name: 'عميل تجريبي 4',
      phone: '01000000000',
      car: 'سيارة تجريبية 4',
      appointment_date: iso(-2),
      appointment_time: '16:00',
      notes: 'ملاحظات تجريبية.',
      status: 'won',
      source: 'facebook',
      agent_note: 'ملاحظة تجريبية.'
    },
    {
      id: 'demo-5',
      created_at: at(60 * 74),
      name: 'عميل تجريبي 5',
      phone: '01000000000',
      car: 'سيارة تجريبية 5',
      appointment_date: '',
      appointment_time: '',
      notes: 'ملاحظات تجريبية.',
      status: 'lost',
      source: 'facebook',
      agent_note: ''
    }
  ]
}

function readLeads() {
  try {
    const raw = localStorage.getItem(LEADS_KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {
    // ignore corrupt storage and reseed
  }
  const seed = demoSeed()
  localStorage.setItem(LEADS_KEY, JSON.stringify(seed))
  return seed
}

function writeLeads(leads) {
  localStorage.setItem(LEADS_KEY, JSON.stringify(leads))
}

/* ---------------------------------- leads --------------------------------- */

function clean(lead) {
  return {
    name: lead.name?.trim() || '',
    phone: lead.phone?.trim() || '',
    car: lead.car?.trim() || null,
    appointment_date: lead.appointment_date || null,
    appointment_time: lead.appointment_time || null,
    notes: lead.notes?.trim() || null,
    source: lead.source || 'form'
  }
}

export async function submitLead(lead) {
  const supabase = await client()
  const payload = clean(lead)

  if (isLive) {
    const { error } = await supabase.from('leads').insert(payload)
    if (error) throw new Error(error.message)
    forgetLeads()
    return
  }

  const leads = readLeads()
  leads.unshift({
    id: (crypto.randomUUID && crypto.randomUUID()) || 'demo-' + Date.now(),
    created_at: new Date().toISOString(),
    status: 'new',
    agent_note: '',
    ...payload
  })
  writeLeads(leads)
}

/*
  The lead list, asked for once at a time.

  The dashboard asks for it as soon as it opens, and the sign-in check already
  started the same request while it was waiting on the profile (see checkMe),
  so both share one query instead of sending two. A result is reused for a few
  seconds; ask for { fresh: true } to reload on purpose, as the refresh button
  does.
*/
const LEADS_TTL_MS = 5000
let leadsCall = null // { at, promise, settled }

export function forgetLeads() {
  leadsCall = null
}

export function listLeads({ fresh = false } = {}) {
  if (!isLive) return Promise.resolve(readLeads().sort((a, b) => (a.created_at < b.created_at ? 1 : -1)))

  const now = Date.now()
  const running = leadsCall && !leadsCall.settled
  if (!running && (fresh || !leadsCall || now - leadsCall.at > LEADS_TTL_MS)) {
    const record = { at: now, settled: false }
    record.promise = (async () => {
      const supabase = await client()
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return data || []
    })().finally(() => {
      record.settled = true
    })
    leadsCall = record
  }
  return leadsCall.promise
}

// Start the list while something else is in flight; failures surface to
// whoever asks for it next.
export function warmLeads() {
  if (!isLive) return
  listLeads().catch(() => {})
}

export async function updateLead(id, patch) {
  const supabase = await client()
  if (isLive) {
    const { error } = await supabase.from('leads').update(patch).eq('id', id)
    if (error) throw new Error(error.message)
    forgetLeads()
    return
  }
  const leads = readLeads()
  const i = leads.findIndex((l) => l.id === id)
  if (i === -1) return
  leads[i] = { ...leads[i], ...patch }
  writeLeads(leads)
}

export async function deleteLead(id) {
  const supabase = await client()
  if (isLive) {
    const { error } = await supabase.from('leads').delete().eq('id', id)
    if (error) throw new Error(error.message)
    forgetLeads()
    return
  }
  writeLeads(readLeads().filter((l) => l.id !== id))
}

/* ---------------------------------- auth ---------------------------------- */

/*
  Sign-in is Google only. Whether a signed-in person may see anything is
  decided by the team_members table in supabase/schema.sql, not by the UI:
  row level security refuses every lead read unless the caller has an active
  row there. The screens below only mirror that decision.

  Without Supabase keys the site is a demo: it keeps everything in this
  browser and the dashboard is a labelled preview. No real data, no real
  accounts.
*/

export const DEMO_PROFILE = {
  email: 'owner@example.com',
  full_name: 'Demo owner',
  role: 'admin',
  status: 'active'
}

const AFTER_LOGIN_KEY = 'carpoint.afterLogin'

export async function signInWithGoogle() {
  const supabase = await client()
  if (!isLive) throw new Error('not-configured')
  sessionStorage.setItem(AFTER_LOGIN_KEY, '#/dashboard')
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      // must be listed under Authentication -> URL Configuration -> Redirect URLs
      redirectTo: window.location.origin + window.location.pathname,
      queryParams: { prompt: 'select_account' }
    }
  })
  if (error) throw new Error(error.message)
}

// Interim email + password sign-in, until Google is switched on. The account
// is created by the admin, never by public sign-up.
export async function signInWithPassword(email, password) {
  const supabase = await client()
  if (!isLive) throw new Error('not-configured')
  if (!email || !password) throw new Error('missing-fields')
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error(error.message)
}

// In demo mode there is nothing to authenticate against, so this is an
// explicitly labelled preview entry, not a login.
export async function signInDemo() {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ email: DEMO_PROFILE.email, demo: true, at: Date.now() }))
  return DEMO_PROFILE
}

export async function signOut() {
  const supabase = await client()
  forgetMe()
  if (isLive) {
    await supabase.auth.signOut()
    return
  }
  localStorage.removeItem(SESSION_KEY)
}

// The Google redirect lands on the bare page URL, so the route we wanted
// before leaving is remembered and restored here.
export function takeAfterLogin() {
  const v = sessionStorage.getItem(AFTER_LOGIN_KEY)
  if (v) sessionStorage.removeItem(AFTER_LOGIN_KEY)
  return v
}

/*
  Who is signed in, and are they allowed in?

  Returns null when nobody is signed in, otherwise
  { session, profile, error } where profile is { email, full_name, role, status }
  or null when the person has no team row. sync_team_member() is the one place
  that links an invited email to the Google account that just signed in.
*/
async function checkMe() {
  const supabase = await client()
  if (!isLive) {
    let s = null
    try {
      s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    } catch (e) {
      s = null
    }
    if (!s) return null
    return { session: s, profile: DEMO_PROFILE, error: '' }
  }

  const {
    data: { session }
  } = await supabase.auth.getSession()
  if (!session) return null

  // The dashboard asks for the leads next. Start that query now, while the
  // profile check below is in flight: they are independent, and on a phone
  // these two round trips are what the screen waits on.
  warmLeads()

  const { data, error } = await supabase.rpc('sync_team_member')
  if (error) return { session, profile: null, error: error.message }

  const row = Array.isArray(data) ? data[0] : data
  if (!row) return { session, profile: null, error: '' }

  return {
    session,
    profile: {
      email: row.email,
      full_name: row.full_name || session.user?.user_metadata?.full_name || '',
      role: row.role,
      status: row.status
    },
    error: ''
  }
}

/*
  One check at a time, shared by everyone who asks.

  The app asks "who is signed in?" on mount, on route changes and on every
  auth event. Each answer is a round trip to sync_team_member (about a second
  on a phone), so an identical question that arrives while a check is already
  running joins that check instead of sending a second request, and a result
  is reused for a few seconds after it lands. Pass { fresh: true } after a
  sign-in or sign-out, when the answer is known to have changed.
*/
const ME_TTL_MS = 15000
let me = null // { at, promise, settled }

export function forgetMe() {
  me = null
}

export function getMe({ fresh = false } = {}) {
  const now = Date.now()
  const running = me && !me.settled
  if (!running && (fresh || !me || now - me.at > ME_TTL_MS)) {
    const record = { at: now, settled: false }
    record.promise = checkMe().finally(() => {
      record.settled = true
    })
    me = record
  }
  return me.promise
}

/* ---------------------------------- team ---------------------------------- */

// Who has access. Admins only: the database refuses the read for everyone else.
const TEAM_KEY = 'carpoint.team.v1'

function demoTeamSeed() {
  const now = Date.now()
  const at = (minsAgo) => new Date(now - minsAgo * 60000).toISOString()
  return [
    { id: 'tm-1', email: 'owner@example.com', full_name: 'صاحب المعرض (تجريبي)', role: 'admin', status: 'active', created_at: at(60 * 24 * 30) },
    { id: 'tm-2', email: 'member@example.com', full_name: 'موظف تجريبي 1', role: 'member', status: 'active', created_at: at(60 * 24 * 9) },
    { id: 'tm-3', email: 'newperson@example.com', full_name: '', role: 'member', status: 'invited', created_at: at(60 * 20) },
    { id: 'tm-4', email: 'pending@example.com', full_name: 'موظف تجريبي 2', role: 'member', status: 'pending', created_at: at(60 * 2) }
  ]
}

function readTeam() {
  try {
    const raw = localStorage.getItem(TEAM_KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {
    /* ignore corrupt storage and reseed */
  }
  const seed = demoTeamSeed()
  localStorage.setItem(TEAM_KEY, JSON.stringify(seed))
  return seed
}

function writeTeam(rows) {
  localStorage.setItem(TEAM_KEY, JSON.stringify(rows))
}

export async function listTeam() {
  const supabase = await client()
  if (isLive) {
    const { data, error } = await supabase
      .from('team_members')
      .select('id, email, full_name, role, status, created_at')
      .order('created_at', { ascending: true })
    if (error) throw new Error(error.message)
    return data || []
  }
  return readTeam()
}

export async function inviteMember(email, role) {
  const supabase = await client()
  const clean = {
    email: String(email || '').trim().toLowerCase(),
    role: role === 'admin' ? 'admin' : 'member',
    status: 'invited'
  }
  if (isLive) {
    const { error } = await supabase.from('team_members').insert(clean)
    if (error) throw new Error(error.message)
    return
  }
  const rows = readTeam()
  if (rows.some((r) => String(r.email).toLowerCase() === clean.email)) throw new Error('duplicate')
  rows.push({ id: 'tm-' + Date.now(), full_name: '', created_at: new Date().toISOString(), ...clean })
  writeTeam(rows)
}

export async function updateMember(id, patch) {
  const supabase = await client()
  if (isLive) {
    const { error } = await supabase.from('team_members').update(patch).eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  const rows = readTeam()
  const i = rows.findIndex((r) => r.id === id)
  if (i === -1) return
  rows[i] = { ...rows[i], ...patch }
  writeTeam(rows)
}

export async function removeMember(id) {
  const supabase = await client()
  if (isLive) {
    const { error } = await supabase.from('team_members').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeTeam(readTeam().filter((r) => r.id !== id))
}

export function friendlyAuthError(message, t) {
  const m = String(message || '')
  const tr = typeof t === 'function' ? t : (k) => k
  if (m === 'missing-fields') return tr('auth.missing')
  if (m === 'not-configured') return tr('login.notConfigured')
  if (m === 'duplicate') return tr('team.duplicate')
  if (/access_denied|user cancelled/i.test(m)) return tr('auth.cancelled')
  if (/invalid login credentials/i.test(m)) return tr('auth.invalid')
  if (/email not confirmed/i.test(m)) return tr('auth.unconfirmed')
  if (/signups not allowed|signup.*disabled/i.test(m)) return tr('auth.signupOff')
  if (/provider is not enabled|unsupported provider|missing oauth secret/i.test(m)) return tr('login.providerOff')
  if (/rate limit|too many/i.test(m)) return tr('auth.rate')
  return m || tr('auth.generic')
}

/* ------------------------------- password -------------------------------- */

/*
  The owner sets his own password. Nobody on the build side ever sees it:
  either he asks for a reset email, or he opens a one-time recovery link we
  hand over. Both land on #/set-password, which calls updateUser with what he
  types.

  The link carries either a token_hash (our email template points straight at
  the site, so the link works in any browser) or the tokens themselves in the
  fragment (Supabase's own verify endpoint redirects that way).
*/
export function recoveryParams() {
  const search = new URLSearchParams(window.location.search)
  const hashRaw = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : ''
  const frag = new URLSearchParams(hashRaw)
  // The router rewrites the hash to reach this screen, so the tokens are read
  // from the copy stashed before that happened.
  const stashed = sessionStorage.getItem('carpoint.recovery') || window.location.hash
  const at = stashed.match(/[#&]?access_token=([^&]+)/)
  const rt = stashed.match(/[#&]?refresh_token=([^&]+)/)
  return {
    tokenHash: search.get('token_hash') || frag.get('token_hash'),
    type: search.get('type') || frag.get('type'),
    accessToken: at ? decodeURIComponent(at[1]) : null,
    refreshToken: rt ? decodeURIComponent(rt[1]) : null,
    wantsReset: search.get('recovery') === '1' || search.get('type') === 'recovery'
  }
}

export async function consumeRecoveryLink() {
  const supabase = await client()
  if (!isLive) return { state: 'none' }
  const p = recoveryParams()
  if (p.tokenHash && p.type === 'recovery') {
    const { error } = await supabase.auth.verifyOtp({ type: 'recovery', token_hash: p.tokenHash })
    if (error) return { state: 'expired', error: error.message }
    cleanUrl()
    return { state: 'ready' }
  }
  if (p.accessToken && p.refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: p.accessToken,
      refresh_token: p.refreshToken
    })
    if (error) return { state: 'expired', error: error.message }
    cleanUrl()
    return { state: 'ready' }
  }
  const {
    data: { session }
  } = await supabase.auth.getSession()
  if (session) return { state: 'ready' }
  return { state: 'expired' }
}

// Keep the token out of the address bar and out of history once it is spent.
function cleanUrl() {
  sessionStorage.removeItem('carpoint.recovery')
  window.history.replaceState(null, '', window.location.pathname + '#/set-password')
}

export async function requestPasswordReset(email) {
  const supabase = await client()
  if (!isLive) throw new Error('not-configured')
  if (!email) throw new Error('missing-fields')
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: window.location.origin + window.location.pathname
  })
  if (error) throw new Error(error.message)
}

export async function setNewPassword(password) {
  const supabase = await client()
  if (!isLive) throw new Error('not-configured')
  if (!password || password.length < 8) throw new Error('password-too-short')
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new Error(error.message)
}
