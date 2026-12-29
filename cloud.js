// Login dan penyimpanan online (Supabase, lewat REST API).
// Publishable key boleh ada di web; data dilindungi login dan RLS.
const cloud = (() => {
  const URL_ = 'https://gzdtkmrhozrofbsbhrsq.supabase.co'
  const KEY = 'sb_publishable_G4ljTodGJyZraAoNjIoDmw_xhOx4xI-'
  const SESSION = 'katering-sesi'
  let session = null
  let version = null // kolom "diubah" terakhir yang dibaca perangkat ini
  try { session = JSON.parse(localStorage.getItem(SESSION)) } catch {}

  const keep = s => {
    session = s
    try {
      if (s) localStorage.setItem(SESSION, JSON.stringify(s))
      else localStorage.removeItem(SESSION)
    } catch {}
  }

  const auth = async (grant, body) => {
    const res = await fetch(`${URL_}/auth/v1/token?grant_type=${grant}`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw Object.assign(Error('auth'), { status: res.status })
    const data = await res.json()
    keep({ access: data.access_token, refresh: data.refresh_token })
  }

  const request = async (query, options = {}, retry = true) => {
    const res = await fetch(`${URL_}/rest/v1/data_app${query}`, {
      ...options,
      headers: { apikey: KEY, Authorization: `Bearer ${session?.access}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    })
    if (res.status === 401 && retry && session) {
      try { await auth('refresh_token', { refresh_token: session.refresh }) }
      catch (e) {
        if (e.status === 400 || e.status === 401) { keep(null); throw Object.assign(Error('sesi'), { status: 401 }) }
        throw e
      }
      return request(query, options, false)
    }
    if (!res.ok) throw Object.assign(Error('data'), { status: res.status })
    return res.json()
  }

  return {
    loggedIn: () => Boolean(session),
    login: (email, password) => auth('password', { email, password }),
    logout: () => { keep(null); version = null },
    async tulis(jenis, poin) {
      const send = () => fetch('/api/tulis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access}` },
        body: JSON.stringify({ jenis, poin }),
      })
      let res = await send()
      if (res.status === 401 && session) {
        try { await auth('refresh_token', { refresh_token: session.refresh }); res = await send() } catch {}
      }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw Error(data.error || 'AI tidak bisa dihubungi.')
      return data.teks
    },
    async load() {
      const rows = await request('?kunci=eq.state&select=isi,diubah')
      version = rows[0]?.diubah ?? null
      return rows[0]?.isi ?? null
    },
    // false = data di server sudah diubah perangkat lain
    async store(isi) {
      const diubah = new Date().toISOString()
      let rows
      if (version === null) {
        try { rows = await request('', { method: 'POST', body: JSON.stringify({ kunci: 'state', isi, diubah }) }) }
        catch (e) { if (e.status === 409) return false; throw e }
      } else {
        rows = await request(`?kunci=eq.state&diubah=eq.${encodeURIComponent(version)}`, { method: 'PATCH', body: JSON.stringify({ isi, diubah }) })
      }
      if (!rows.length) return false
      version = rows[0].diubah
      return true
    },
  }
})()
