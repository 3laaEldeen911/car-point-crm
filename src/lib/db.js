import { createClient } from '@supabase/supabase-js'

/*
  One data layer for both modes.

  - Live: VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are set at build time
    (see .env.example). Everything goes to Supabase and the dashboard sits
    behind Supabase Auth.
  - Demo: no keys yet, so leads live in this browser's localStorage and the
    login accepts any email/password. Same functions, same shapes, so the
    dashboard code never branches.

  Only the anon key is ever used here. It is public by design: row level
  security in supabase/schema.sql is what keeps leads readable only by a
  signed-in user.
*/

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isLive = Boolean(url && anonKey)
export const supabase = isLive ? createClient(url, anonKey) : null

const LEADS_KEY = 'carpoint.leads.v1'
const SESSION_KEY = 'carpoint.session.v1'

/* ---------------------------------- demo ---------------------------------- */

function iso(offsetDays) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

function demoSeed() {
  const now = Date.now()
  const at = (minsAgo) => new Date(now - minsAgo * 60000).toISOString()
  return [
    {
      id: 'demo-1',
      created_at: at(35),
      name: 'علي أبو غريبة',
      phone: '01222212102',
      car: 'كيا سول موديل 2017',
      appointment_date: iso(2),
      appointment_time: '22:00',
      notes: 'عايز يشوف العربية قبل ما يقرر، ومحتاج يعرف القسط.',
      status: 'new',
      source: 'facebook',
      agent_note: ''
    },
    {
      id: 'demo-2',
      created_at: at(180),
      name: 'محمود السيد',
      phone: '01012345678',
      car: 'تويوتا كورولا 2020',
      appointment_date: iso(1),
      appointment_time: '18:30',
      notes: 'بيدفع كاش.',
      status: 'contacted',
      source: 'facebook',
      agent_note: 'اتكلمت معاه، جاي بكرة الساعة ٦ ونص.'
    },
    {
      id: 'demo-3',
      created_at: at(60 * 26),
      name: 'هبة عبد الرحمن',
      phone: '01198765432',
      car: 'هيونداي إلنترا 2019',
      appointment_date: iso(3),
      appointment_time: '12:00',
      notes: '',
      status: 'interested',
      source: 'facebook',
      agent_note: 'محتاجة تمويل بنكي، هبعتلها العروض.'
    },
    {
      id: 'demo-4',
      created_at: at(60 * 50),
      name: 'كريم فتحي',
      phone: '01555667788',
      car: 'شيفروليه أوبترا 2018',
      appointment_date: iso(-2),
      appointment_time: '16:00',
      notes: 'بيسأل عن الضمان.',
      status: 'won',
      source: 'facebook',
      agent_note: 'خلصنا الحجز، استلم يوم الأحد.'
    },
    {
      id: 'demo-5',
      created_at: at(60 * 74),
      name: 'سارة منصور',
      phone: '01234567890',
      car: 'نيسان صني 2021',
      appointment_date: '',
      appointment_time: '',
      notes: 'بتسأل على المتاح بس.',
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
  const payload = clean(lead)

  if (isLive) {
    const { error } = await supabase.from('leads').insert(payload)
    if (error) throw new Error(error.message)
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

export async function listLeads() {
  if (isLive) {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return data || []
  }
  return readLeads().sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
}

export async function updateLead(id, patch) {
  if (isLive) {
    const { error } = await supabase.from('leads').update(patch).eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  const leads = readLeads()
  const i = leads.findIndex((l) => l.id === id)
  if (i === -1) return
  leads[i] = { ...leads[i], ...patch }
  writeLeads(leads)
}

export async function deleteLead(id) {
  if (isLive) {
    const { error } = await supabase.from('leads').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLeads(readLeads().filter((l) => l.id !== id))
}

/* ---------------------------------- auth ---------------------------------- */

export async function signIn(email, password) {
  if (isLive) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    return
  }
  if (!email || !password) throw new Error('اكتب الإيميل والباسورد')
  localStorage.setItem(SESSION_KEY, JSON.stringify({ email, at: Date.now() }))
}

export async function signOut() {
  if (isLive) {
    await supabase.auth.signOut()
    return
  }
  localStorage.removeItem(SESSION_KEY)
}

export async function getSession() {
  if (isLive) {
    const { data } = await supabase.auth.getSession()
    return data.session
  }
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
  } catch (e) {
    return null
  }
}

export function friendlyAuthError(message) {
  const m = String(message || '')
  if (/invalid login credentials/i.test(m)) return 'الإيميل أو الباسورد غلط'
  if (/email not confirmed/i.test(m)) return 'الإيميل مش متأكد. أكّده من إيميلك الأول.'
  if (/rate limit|too many/i.test(m)) return 'محاولات كتير، استنى دقيقة وجرب تاني.'
  return m || 'حصلت مشكلة، جرب تاني'
}
