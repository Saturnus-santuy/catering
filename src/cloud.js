// Login dan penyimpanan online (Supabase, lewat REST API).
// Publishable key boleh ada di web; data dilindungi login dan RLS.
const SUPABASE_URL = 'https://gzdtkmrhozrofbsbhrsq.supabase.co'
const SUPABASE_KEY = 'sb_publishable_G4ljTodGJyZraAoNjIoDmw_xhOx4xI-'
const SESSION_STORAGE_KEY = 'katering-sesi'

let session = null
// Kolom "diubah" terakhir yang dibaca perangkat ini, untuk deteksi konflik.
let version = null

try {
  session = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY))
} catch {
  session = null
}

const keepSession = (next) => {
  session = next
  try {
    if (next) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next))
    else localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Penyimpanan lokal bisa diblokir; sesi tetap jalan di memori.
  }
}

const authenticate = async (grantType, body) => {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=${grantType}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw Object.assign(Error('auth'), { status: response.status })
  const data = await response.json()
  keepSession({ access: data.access_token, refresh: data.refresh_token })
}

const refreshSession = async () => {
  try {
    await authenticate('refresh_token', { refresh_token: session.refresh })
  } catch (error) {
    if (error.status === 400 || error.status === 401) {
      keepSession(null)
      throw Object.assign(Error('sesi'), { status: 401 })
    }
    throw error
  }
}

const request = async (query, options = {}, retry = true) => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/data_app${query}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${session?.access}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
  })
  if (response.status === 401 && retry && session) {
    await refreshSession()
    return request(query, options, false)
  }
  if (!response.ok) throw Object.assign(Error('data'), { status: response.status })
  return response.json()
}

export const cloud = {
  loggedIn: () => Boolean(session),

  login: (email, password) => authenticate('password', { email, password }),

  logout: () => {
    keepSession(null)
    version = null
  },

  // Panggilan AI lewat fungsi server, token login ikut dikirim.
  async ai(payload) {
    const send = () =>
      fetch('/api/tulis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access}`,
        },
        body: JSON.stringify(payload),
      })
    let response = await send()
    if (response.status === 401 && session) {
      try {
        await refreshSession()
        response = await send()
      } catch {
        // Biarkan pesan galat dari server yang tampil.
      }
    }
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw Error(data.error || 'AI tidak bisa dihubungi.')
    return data
  },

  async load() {
    const rows = await request('?kunci=eq.state&select=isi,diubah')
    version = rows[0]?.diubah ?? null
    return rows[0]?.isi ?? null
  },

  // false berarti data di server sudah diubah perangkat lain.
  async store(content) {
    const changedAt = new Date().toISOString()
    let rows
    if (version === null) {
      try {
        rows = await request('', { method: 'POST', body: JSON.stringify({ kunci: 'state', isi: content, diubah: changedAt }) })
      } catch (error) {
        if (error.status === 409) return false
        throw error
      }
    } else {
      rows = await request(`?kunci=eq.state&diubah=eq.${encodeURIComponent(version)}`, {
        method: 'PATCH',
        body: JSON.stringify({ isi: content, diubah: changedAt }),
      })
    }
    if (!rows.length) return false
    version = rows[0].diubah
    return true
  },
}
