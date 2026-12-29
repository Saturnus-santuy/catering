// Kerangka halaman: kepala aplikasi, isi, dan menu bawah.
import { brand } from '../data/config.js'
import { icon } from '../lib/icons.js'
import { escapeHtml, formatDate, localDay } from '../lib/format.js'
import { getState } from '../store.js'

const tabs = [
  { page: 'home', label: 'Beranda', glyph: 'home' },
  { page: 'letters', label: 'Surat', glyph: 'file' },
  { page: 'new', label: 'Baru', glyph: 'plus' },
  { page: 'archive', label: 'Riwayat', glyph: 'archive' },
  { page: 'settings', label: 'Pengaturan', glyph: 'settings' },
]

const header = (businessName) => {
  const isBrand = businessName === brand.name
  return `
  <header class="sticky top-0 z-20 border-b-[3px] border-foreground bg-background">
    <div class="mx-auto flex min-h-20 w-full max-w-6xl items-center justify-between gap-3 px-4">
      <button type="button" data-action="home" aria-label="Ke Beranda" class="flex items-center gap-3 text-left">
        ${
          isBrand
            ? `<img src="${brand.logo}" alt="" width="700" height="304" class="h-12 w-auto object-contain">`
            : `<span class="grid size-11 place-items-center border-2 border-foreground bg-primary text-primary-foreground">${icon('crown', 24)}</span>`
        }
        <span class="border-l-[3px] border-foreground pl-3">
          <strong class="block font-display text-lg font-extrabold leading-tight text-foreground">${escapeHtml(businessName)}</strong>
          <small class="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">${escapeHtml(brand.tagline)}</small>
        </span>
      </button>
      <div class="hidden items-center gap-2 border-2 border-foreground bg-card px-3 py-1.5 text-xs font-bold uppercase tracking-wide shadow-[3px_3px_0_0_#111] sm:flex">
        ${icon('calendar', 16)}<span>${formatDate(localDay(), true)}</span>
      </div>
    </div>
  </header>`
}

const navigation = (current) => `
  <nav aria-label="Menu utama" class="fixed inset-x-0 bottom-0 z-20 border-t-[3px] border-foreground bg-background">
    <div class="mx-auto grid max-w-2xl grid-cols-5">
      ${tabs
        .map(
          (tab) => `
        <button type="button" data-action="${tab.page}" ${
          tab.page === current ? 'aria-current="page"' : ''
        } class="flex flex-col items-center gap-1 py-2 text-[0.7rem] font-bold uppercase tracking-wide ${
          tab.page === current ? 'text-foreground' : 'text-muted-foreground hover:bg-secondary'
        }">
          <span class="grid size-9 place-items-center border-2 ${
            tab.page === current ? 'border-foreground bg-secondary' : 'border-transparent'
          }">${icon(tab.glyph, 20)}</span>
          ${tab.label}
        </button>`,
        )
        .join('')}
    </div>
  </nav>`

export const shell = (content) => {
  const state = getState()
  return `
    ${header(state.business?.name || brand.name)}
    <main class="mx-auto w-full max-w-6xl px-4 pb-28 pt-6">${content}</main>
    ${navigation(currentPage())}
    <div id="toast" role="status" hidden class="fixed inset-x-4 bottom-20 z-30 mx-auto max-w-md border-2 border-foreground bg-secondary px-4 py-3 text-sm font-bold text-foreground shadow-[4px_4px_0_0_#111]"></div>
    <dialog id="preview" aria-labelledby="preview-title" class="m-auto w-[min(960px,94vw)] max-h-[92vh] overflow-y-auto border-[3px] border-foreground bg-card p-0 text-card-foreground shadow-[10px_10px_0_0_#111]"></dialog>`
}

// Halaman yang sedang tampil, dipakai untuk menandai menu bawah.
let current = 'home'
export const currentPage = () => current
export const setCurrentPage = (page) => {
  current = page
}

export const highlightLastWord = (name) =>
  escapeHtml(name).replace(/ (\S+)$/, ' <span class="text-secondary">$1</span>')
