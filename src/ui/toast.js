// Pesan singkat di bawah layar untuk hasil simpan atau galat.
let timer

export const notify = (message, isError = false) => {
  const toast = document.querySelector('#toast')
  if (!toast) return
  toast.textContent = message
  toast.hidden = false
  toast.className = isError
    ? 'toast-in fixed inset-x-4 bottom-20 z-30 mx-auto max-w-md border-2 border-foreground bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground shadow-[4px_4px_0_0_#111]'
    : 'toast-in fixed inset-x-4 bottom-20 z-30 mx-auto max-w-md border-2 border-foreground bg-secondary px-4 py-3 text-sm font-bold text-foreground shadow-[4px_4px_0_0_#111]'
  clearTimeout(timer)
  timer = setTimeout(() => {
    toast.hidden = true
  }, 5500)
}
