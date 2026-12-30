// Pemberitahuan koneksi: turun dari atas saat internet putus, lalu hilang saat pulih.
import { icon } from '../lib/icons.js'

let banner
let onlineTimer
let hideTimer

const element = () => {
  if (banner?.isConnected) return banner
  banner = document.createElement('div')
  banner.id = 'net-banner'
  banner.setAttribute('role', 'status')
  banner.setAttribute('aria-live', 'polite')
  banner.hidden = true
  document.body.append(banner)
  return banner
}

const render = (online) => {
  const box = element()
  clearTimeout(hideTimer)
  box.dataset.state = online ? 'online' : 'offline'
  box.className = `net-in ${online ? 'bg-foreground text-secondary' : 'bg-secondary text-foreground'}`
  box.hidden = false
  box.innerHTML = `
    <span aria-hidden="true" class="brutal-stripes block h-2 border-b-[3px] border-foreground"></span>
    <span class="flex items-center gap-3 px-3 py-2.5">
      <span aria-hidden="true" class="grid size-9 shrink-0 place-items-center border-2 border-current ${
        online ? '' : 'net-signal'
      }">${icon(online ? 'wifi' : 'wifi-off', 20)}</span>
      <span class="min-w-0 flex-1 leading-tight">
        <strong class="block text-[0.78rem] font-extrabold uppercase tracking-[0.14em]">${
          online ? 'Internet kembali' : 'Tidak ada internet'
        }</strong>
        <small class="mt-0.5 block text-xs font-bold ${
          online ? 'text-secondary' : 'text-muted-foreground'
        }">${
          online
            ? 'Data sudah bisa disimpan lagi.'
            : 'Data belum bisa disimpan. Periksa koneksi lalu coba lagi.'
        }</small>
      </span>
    </span>`
  box.classList.remove('net-in')
  void box.offsetWidth
  box.classList.add('net-in')
}

const dismiss = () => {
  const box = element()
  box.classList.remove('net-in')
  box.classList.add('net-out')
  hideTimer = setTimeout(() => {
    box.hidden = true
    box.classList.remove('net-out')
    box.dataset.state = 'idle'
  }, 220)
}

// Baca keadaan internet sekarang, lalu tampilkan atau sembunyikan pemberitahuan.
export const syncNetwork = () => {
  const box = element()
  clearTimeout(onlineTimer)

  if (!navigator.onLine) {
    if (box.hidden || box.dataset.state !== 'offline' || box.classList.contains('net-out')) render(false)
    return
  }

  if (box.dataset.state !== 'offline' || box.hidden) return
  render(true)
  onlineTimer = setTimeout(dismiss, 2600)
}

export const initNetwork = () => {
  window.addEventListener('offline', syncNetwork)
  window.addEventListener('online', syncNetwork)
  syncNetwork()
}
