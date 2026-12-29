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
  <header class="sticky top-0 z-20 border-b-[3px] border-foreground bg-primary pt-[env(safe-area-inset-top)] text-primary-foreground">
    <div aria-hidden="true" class="brutal-stripes h-2 border-b-[3px] border-foreground"></div>
    <div class="mx-auto flex min-h-20 w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
      <button type="button" data-action="home" aria-label="Ke Beranda" class="group flex min-w-0 items-center gap-3 text-left">
        ${
          isBrand
            ? `<span class="shrink-0 border-2 border-foreground bg-card px-2 py-1 shadow-[3px_3px_0_0_#111] transition-transform duration-150 group-hover:-rotate-3">
                 <img src="${brand.logo}" alt="" width="700" height="304" class="h-9 w-auto max-w-[112px] object-contain sm:h-10">
               </span>`
            : `<span class="grid size-12 shrink-0 place-items-center border-[3px] border-foreground bg-secondary text-foreground shadow-[3px_3px_0_0_#111] transition-transform duration-150 group-hover:-rotate-3">${icon('crown', 24)}</span>`
        }
        <span class="min-w-0 border-l-[3px] border-secondary pl-3">
          <strong class="block truncate font-display text-lg font-extrabold leading-tight tracking-tight text-primary-foreground">${escapeHtml(businessName)}</strong>
          <small class="mt-0.5 flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-secondary">
            ${icon('crown', 12)}<span class="truncate">${escapeHtml(brand.tagline)}</span>
          </small>
        </span>
      </button>
      <div class="hidden shrink-0 items-center gap-2 border-2 border-foreground bg-secondary px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-foreground shadow-[3px_3px_0_0_#111] sm:flex">
        ${icon('calendar', 16)}<span>${formatDate(localDay(), true)}</span>
      </div>
    </div>
  </header>`
}

const navigation = (current) => `
  <nav aria-label="Menu utama" class="fixed inset-x-0 bottom-0 z-20 border-t-[3px] border-foreground bg-background pb-[env(safe-area-inset-bottom)]">
    <div class="mx-auto grid max-w-2xl grid-cols-5">
      ${tabs
        .map(
          (tab) => `
        <button type="button" data-action="${tab.page}" ${
          tab.page === current ? 'aria-current="page"' : ''
        } class="group flex flex-col items-center gap-1 py-2 text-[0.7rem] font-bold uppercase tracking-wide transition-colors duration-150 ${
          tab.page === current ? 'text-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
        }">
          <span class="grid size-9 place-items-center border-2 transition-transform duration-150 group-hover:-translate-y-0.5 group-active:translate-y-0 group-active:scale-95 ${
            tab.page === current ? 'border-foreground bg-secondary pop-once' : 'border-transparent group-hover:border-foreground'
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
    <main class="enter-stagger mx-auto w-full max-w-6xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6">${content}</main>
    ${navigation(currentPage())}
    <div id="toast" role="status" hidden class="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-md border-2 border-foreground bg-secondary px-4 py-3 text-sm font-bold text-foreground shadow-[4px_4px_0_0_#111]"></div>
    <dialog id="preview" aria-labelledby="preview-title" class="m-auto max-h-[92dvh] w-[calc(100%-1rem)] max-w-[960px] overflow-y-auto border-[3px] border-foreground bg-card p-0 text-card-foreground shadow-[6px_6px_0_0_#111] sm:shadow-[10px_10px_0_0_#111]"></dialog>`
}

// Halaman yang sedang tampil, dipakai untuk menandai menu bawah.
let current = 'home'
export const currentPage = () => current
export const setCurrentPage = (page) => {
  current = page
}

export const highlightLastWord = (name) =>
  escapeHtml(name).replace(/ (\S+)$/, ' <span class="text-secondary">$1</span>')
