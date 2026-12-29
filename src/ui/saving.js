// Penanda simpan: garis tipis di atas layar, dan tombol yang sedang bekerja.
const MIN_VISIBLE = 360
let started = 0
let finishTimer

const track = () => document.querySelector('#save-bar')
const fill = () => track()?.querySelector('span')

// Nyalakan saat data mulai dikirim, matikan setelah selesai.
export const setSaving = (active) => {
  const bar = track()
  const barFill = fill()
  if (!bar || !barFill) return
  clearTimeout(finishTimer)

  if (active) {
    // Simpan berturut-turut tidak mengulang garis dari nol.
    if (started) return
    started = performance.now()
    barFill.style.transition = 'none'
    barFill.style.transform = 'scaleX(0)'
    void barFill.offsetWidth
    barFill.style.transition = 'transform 620ms cubic-bezier(0.22, 0.68, 0.32, 1)'
    barFill.style.transform = 'scaleX(0.82)'
    bar.style.transitionDelay = '0ms'
    bar.style.transition = 'opacity 140ms ease'
    bar.style.opacity = '1'
    return
  }

  if (!started) return
  const wait = Math.max(0, MIN_VISIBLE - (performance.now() - started))
  started = 0
  finishTimer = setTimeout(() => {
    barFill.style.transition = 'transform 160ms ease-out'
    barFill.style.transform = 'scaleX(1)'
    bar.style.transition = 'opacity 260ms ease'
    bar.style.transitionDelay = '150ms'
    bar.style.opacity = '0'
    finishTimer = setTimeout(() => {
      barFill.style.transition = 'none'
      barFill.style.transform = 'scaleX(0)'
    }, 460)
  }, wait)
}

// Tombol langsung terasa ditekan: pemutar kecil dan kunci klik ganda.
export const runBusy = async (button, task) => {
  if (!button || button.dataset.busy) return undefined
  const spinner = document.createElement('span')
  spinner.className = 'btn-spinner'
  spinner.setAttribute('aria-hidden', 'true')
  button.dataset.busy = 'true'
  button.setAttribute('aria-busy', 'true')
  button.classList.add('is-busy')
  button.append(spinner)
  try {
    return await task()
  } finally {
    if (button.isConnected) {
      spinner.remove()
      delete button.dataset.busy
      button.removeAttribute('aria-busy')
      button.classList.remove('is-busy')
    }
  }
}
