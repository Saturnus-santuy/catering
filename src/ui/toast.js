// Pesan singkat di bawah layar untuk hasil simpan atau galat.
import { escapeHtml } from '../lib/format.js'
import { icon } from '../lib/icons.js'

const DURATION = 4200
let hideTimer
let cleanTimer

export const notify = (message, kind = 'success') => {
  const toast = document.querySelector('#toast')
  if (!toast) return
  const isError = kind === true || kind === 'error'
  const base =
    'toast-in fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-start gap-3 overflow-hidden border-2 border-foreground px-4 py-3 text-sm font-bold shadow-[4px_4px_0_0_#111]'
  toast.className = `${base} ${
    isError ? 'bg-destructive text-destructive-foreground' : 'bg-card text-foreground'
  }`
  toast.innerHTML = `
    <span class="mt-px grid size-6 shrink-0 place-items-center border-2 border-current ${
      isError ? '' : 'bg-secondary text-foreground'
    }">${icon(isError ? 'info' : 'check', 14)}</span>
    <span class="flex-1 leading-snug">${escapeHtml(message)}</span>
    <span aria-hidden="true" class="toast-timer" style="animation-duration:${DURATION}ms"></span>`
  toast.hidden = false

  // Mainkan ulang gerak masuk, juga saat pesan berganti cepat.
  toast.classList.remove('toast-in')
  void toast.offsetWidth
  toast.classList.add('toast-in')

  clearTimeout(hideTimer)
  clearTimeout(cleanTimer)
  hideTimer = setTimeout(() => {
    toast.classList.add('toast-out')
    cleanTimer = setTimeout(() => {
      toast.hidden = true
      toast.classList.remove('toast-out')
    }, 210)
  }, DURATION)
}
