// Riwayat surat keluar, dengan pencarian langsung.
import { escapeHtml, formatDate } from '../lib/format.js'
import { icon } from '../lib/icons.js'
import { getState } from '../store.js'
import { Card, EmptyState, IconTile, PageTitle } from '../ui/components.js'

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

export const archiveRows = (query = '') => {
  const needle = query.trim().toLocaleLowerCase('id')
  const letters = getState().letters.filter((letter) =>
    `${letter.no || ''} ${letter.kind} ${letter.subject} ${letter.recipient}`
      .toLocaleLowerCase('id')
      .includes(needle),
  )
  if (!letters.length) {
    return EmptyState({
      title: needle ? 'Surat tidak ditemukan' : 'Belum ada surat keluar',
      copy: needle ? 'Coba kata kunci yang berbeda.' : 'Surat dan invoice yang dibuat akan muncul di sini.',
      glyph: 'search',
    })
  }
  return letters.map(letterRow).join('')
}

export const renderArchive = () => `
  ${PageTitle({ title: 'Riwayat Surat Keluar', copy: 'Semua surat dan invoice yang pernah dibuat.' })}
  ${Card({
    title: 'Cari Surat',
    children: `
      <label class="block space-y-1.5 text-sm font-semibold">
        <span>Cari nomor, jenis, atau instansi</span>
        <input type="search" id="archive-search" autocomplete="off" class="h-11 w-full border-2 border-foreground bg-card px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2">
      </label>
      <div id="archive-results" aria-live="polite" class="mt-3">${archiveRows()}</div>`,
  })}`
