// Fungsi server Vercel: menulis draf isi surat dengan Gemini.
// GEMINI_API_KEY disimpan di Environment Variables Vercel, tidak pernah dikirim ke browser.
const SUPABASE_URL = 'https://gzdtkmrhozrofbsbhrsq.supabase.co'
const SUPABASE_KEY = 'sb_publishable_G4ljTodGJyZraAoNjIoDmw_xhOx4xI-'

module.exports = async (req, res) => {
  const fail = (code, error) => res.status(code).json({ error })
  if (req.method !== 'POST') return fail(405, 'Metode tidak didukung.')
  try {
    // Hanya pengguna yang sudah login yang boleh memakai AI
    const user = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_KEY, Authorization: req.headers.authorization || '' },
    })
    if (!user.ok) return fail(401, 'Sesi berakhir. Silakan masuk lagi.')

    const { jenis, poin } = req.body || {}
    if (typeof poin !== 'string' || !poin.trim() || poin.length > 600) return fail(400, 'Isi poin surat (maksimal 600 karakter).')
    if (!process.env.GEMINI_API_KEY) return fail(500, 'GEMINI_API_KEY belum dipasang di Vercel.')

    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
    const ai = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: 'Anda menulis isi surat resmi berbahasa Indonesia untuk usaha katering. Tulis hanya isi surat: mulai dari "Dengan hormat," sampai kalimat penutup, 2 sampai 3 paragraf singkat, tanpa markdown. Jangan tulis kop, nomor, tanggal, perihal, alamat tujuan, atau tanda tangan. Jangan mengarang harga, tanggal, nama, atau janji yang tidak ada di poin. Jangan pakai isian kosong dalam kurung.' }] },
        contents: [{ role: 'user', parts: [{ text: `Jenis surat: ${String(jenis || 'Lainnya').slice(0, 60)}\nPoin: ${poin.trim()}` }] }],
      }),
    })
    if (ai.status === 429) return fail(429, 'Kuota AI sedang habis. Coba lagi nanti.')
    if (!ai.ok) {
      console.error(ai.status, await ai.text())
      return fail(502, `AI gagal menjawab (kode ${ai.status}).`)
    }
    const data = await ai.json()
    const teks = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim()
    if (!teks) return fail(502, 'AI tidak memberi jawaban. Coba ubah poinnya.')
    return res.status(200).json({ teks: teks.slice(0, 5000) })
  } catch (e) {
    console.error(e)
    return fail(500, 'Terjadi kesalahan di server.')
  }
}
