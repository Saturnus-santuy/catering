// Riwayat surat keluar, dengan pencarian langsung dan filter.
import { escapeHtml, formatDate } from '../lib/format.js'
import { icon } from '../lib/icons.js'
import { getState } from '../store.js'
import { Button, Card, EmptyState, IconTile, PageTitle, inputClass } from '../ui/components.js'

const defaults = () => ({ query: '', kind: 'all', month: 'all', sort: 'new' })

// Filter bertahan saat halaman dirender ulang.
export const archiveFilters = defaults()

export const setArchiveFilter = (key, value) => {
  archiveFilters[key] = value
}

export const resetArchiveFilters = () => {
  Object.assign(archiveFilters, defaults())
}

const monthLabel = (month) =>
  new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(`${month}-01T12:00:00`))

// Pilihan filter diambil dari data yang ada, jadi selalu cocok.
const kindChoices = (letters) =>
  [...new Set(letters.map((letter) => letter.kind).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'id'),
  )

const monthChoices = (letters) =>
  [...new Set(letters.map((letter) => (letter.day || '').slice(0, 7)).filter((month) => month.length === 7))].sort(
    (a, b) => b.localeCompare(a),
  )

// Jenis dan bulan yang dipilih tetap tampil walau datanya sudah berubah.
const withChoice = (choices, value) => (value !== 'all' && !choices.includes(value) ? [value, ...choices] : choices)

const option = (value, label, current) =>
  `<option value="${escapeHtml(value)}"${value === current ? ' selected' : ''}>${escapeHtml(label)}</option>`

const selectField = (id, label, options) => `
  <label class="block space-y-1.5 text-sm font-semibold">
    <span>${escapeHtml(label)}</span>
    <select id="${id}" class="${inputClass}">${options.join('')}</select>
  </label>`

const letterRow = (letter) => `
  <button type="button" data-action="archived" data-id="${escapeHtml(letter.id)}"
    class="flex w-full items-center gap-3 border-b-2 border-foreground px-1 py-3 text-left transition-colors last:border-0 hover:bg-secondary">
    ${IconTile('file', 'rose')}
    <span class="min-w-0 flex-1">
      <strong class="block truncate text-sm">${escapeHtml(letter.subject)}</strong>
      <small class="text-xs text-muted-foreground">
        ${letter.no ? `${escapeHtml(letter.no)} · ` : ''}${escapeHtml(letter.recipient)} · ${formatDate(letter.day)}
      </small>
    </span>
    <span class="text-muted-foreground">${icon('chevron', 18)}</span>
  </button>`

const matches = (letter, needle) => {
  const { kind, month } = archiveFilters
  if (kind !== 'all' && letter.kind !== kind) return false
  if (month !== 'all' && !(letter.day || '').startsWith(month)) return false
  return `${letter.no || ''} ${letter.kind} ${letter.subject} ${letter.recipient}`
    .toLocaleLowerCase('id')
    .includes(needle)
}

export const archiveRows = () => {
  const all = getState().letters
  const needle = archiveFilters.query.trim().toLocaleLowerCase('id')
  const letters = all
    .filter((letter) => matches(letter, needle))
    .sort((a, b) => {
      const order = String(a.day || '').localeCompare(String(b.day || ''))
      return archiveFilters.sort === 'old' ? order : -order
    })
  const count = `<p class="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Menampilkan ${letters.length} dari ${all.length} surat</p>`
  if (!letters.length) {
    const filtered = needle || archiveFilters.kind !== 'all' || archiveFilters.month !== 'all'
    return `${count}${EmptyState({
      title: filtered ? 'Surat tidak ditemukan' : 'Belum ada surat keluar',
      copy: filtered ? 'Coba kata kunci atau filter lain.' : 'Surat dan invoice yang dibuat akan muncul di sini.',
      glyph: 'search',
    })}`
  }
  return `${count}${letters.map(letterRow).join('')}`
}

export const renderArchive = () => {
  const letters = getState().letters
  const { query, kind, month, sort } = archiveFilters
  const kinds = withChoice(kindChoices(letters), kind)
  const months = withChoice(monthChoices(letters), month)
  const changed = query.trim() || kind !== 'all' || month !== 'all' || sort !== 'new'
  return `
  ${PageTitle({ title: 'Riwayat Surat Keluar', copy: 'Semua surat dan invoice yang pernah dibuat.' })}
  ${Card({
    title: 'Cari dan Filter Surat',
    actions: changed ? Button({ label: 'Atur Ulang', action: 'archive-reset', variant: 'link', size: 'sm' }) : '',
    children: `
      <label class="block space-y-1.5 text-sm font-semibold">
        <span>Cari nomor, jenis, atau instansi</span>
        <input type="search" id="archive-search" autocomplete="off" value="${escapeHtml(query)}" class="h-11 w-full border-2 border-foreground bg-card px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2">
      </label>
      <div class="mt-3 grid gap-3 sm:grid-cols-3">
        ${selectField('archive-kind', 'Jenis dokumen', [
          option('all', 'Semua jenis', kind),
          ...kinds.map((value) => option(value, value, kind)),
        ])}
        ${selectField('archive-month', 'Bulan surat', [
          option('all', 'Semua bulan', month),
          ...months.map((value) => option(value, monthLabel(value), month)),
        ])}
        ${selectField('archive-sort', 'Urutan', [
          option('new', 'Terbaru dulu', sort),
          option('old', 'Terlama dulu', sort),
        ])}
      </div>
      <div id="archive-results" aria-live="polite" class="mt-4">${archiveRows()}</div>`,
  })}`
}
