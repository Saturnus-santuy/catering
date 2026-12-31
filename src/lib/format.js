// Pemformat teks, uang, tanggal, dan unduhan berkas.

export const escapeHtml = (value = '') =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  )

export const rupiah = (amount = 0) => `Rp${new Intl.NumberFormat('id-ID').format(amount)}`

// Persen tanpa nol berlebih, contoh: 16,67. Dipakai untuk menampilkan DP.
export const percentText = (value = 0) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)

// Persen untuk isian angka di form, maksimal 4 angka di belakang koma.
export const percentValue = (value = 0) => String(Math.round(value * 10000) / 10000)

// Tanggal lokal berformat YYYY-MM-DD, tanpa masalah zona waktu.
export const localDay = (offsetDays = 0, from = new Date()) => {
  const day = new Date(from)
  day.setDate(day.getDate() + offsetDays)
  const month = String(day.getMonth() + 1).padStart(2, '0')
  return `${day.getFullYear()}-${month}-${String(day.getDate()).padStart(2, '0')}`
}

// "5 Jan 2027", atau "Selasa, 5 Januari 2027" bila panjang.
export const formatDate = (day, long = false) =>
  new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: long ? 'long' : 'short',
    year: 'numeric',
    ...(long ? { weekday: 'long' } : {}),
  }).format(new Date(`${day}T12:00:00`))

// Teks bebas dipakai sebagai nama berkas yang aman.
export const slugify = (text, fallback = 'surat') =>
  String(text)
    .replace(/[^\p{L}\p{N}-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || fallback

export const uid = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`

export const downloadFile = (file, name) => {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
