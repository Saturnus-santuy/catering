// Nilai tetap aplikasi: merek, tahap pesanan, template surat.
export const brand = {
  name: 'Akiki Pratama Catering',
  tagline: 'Administrasi Katering',
  logo: './assets/logo.webp',
  initials: 'AP',
}

export const STAGES = ['Penawaran', 'Deal', 'Terkirim', 'Lunas']

// Jenis surat manual, kode nomor surat, dan template isi bawaannya.
export const LETTER_KINDS = [
  'Penawaran Kerja Sama',
  'Konfirmasi Pesanan',
  'Permohonan Pembayaran',
  'Ucapan Terima Kasih',
  'Lainnya',
]

export const LETTER_KIND_CODES = ['SPW', 'KP', 'PP', 'UTK', 'SRT']

export const LETTER_TEMPLATES = [
  'Dengan hormat,\n\nKami menawarkan kerja sama penyediaan katering untuk kegiatan instansi Bapak/Ibu. Kami siap mendiskusikan pilihan menu dan jadwal sesuai kebutuhan.\n\nTerima kasih atas perhatian Bapak/Ibu.',
  'Dengan hormat,\n\nKami mengonfirmasi pesanan katering dari instansi Bapak/Ibu. Mohon periksa kembali rincian pesanan dan jadwal pengiriman yang telah disepakati.\n\nTerima kasih.',
  'Dengan hormat,\n\nKami memohon pelunasan atas pesanan katering sesuai tagihan yang telah disampaikan. Mohon informasikan kepada kami setelah pembayaran dilakukan.\n\nTerima kasih.',
  'Dengan hormat,\n\nTerima kasih telah mempercayakan kebutuhan katering instansi Bapak/Ibu kepada kami. Kami berharap dapat kembali melayani pada kesempatan berikutnya.',
  '',
]

// Dokumen pesanan, urut sesuai tombol di halaman rincian pesanan.
export const ORDER_DOCUMENTS = [
  { type: 'Surat Penawaran', code: 'SPH' },
  { type: 'Surat Jalan', code: 'SJ' },
  { type: 'Invoice', code: 'INV' },
  { type: 'Kwitansi', code: 'KWT' },
]

export const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

export const LEGACY_STORAGE_KEY = 'dapur-mahkota-v1'

// Akun baru mulai dari data kosong, tanpa pesanan contoh.
export const blankData = () => ({
  business: { name: brand.name, address: '', contact: '' },
  menu: [],
  orders: [],
  letters: [],
})
