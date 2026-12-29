// Pesan singkat di bawah layar untuk hasil simpan atau galat.
let timer

export const notify = (message, isError = false) => {
  const toast = document.querySelector('#toast')
  if (!toast) return
  toast.textContent = message
  toast.hidden = false
  const base =
    'toast-in fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-md border-2 border-foreground px-4 py-3 text-sm font-bold shadow-[4px_4px_0_0_#111]'
  toast.className = isError
    ? `${base} bg-destructive text-destructive-foreground`
    : `${base} bg-secondary text-foreground`
  clearTimeout(timer)
  timer = setTimeout(() => {
    toast.hidden = true
  }, 5500)
}
