// Membuka aplikasi: masuk, memuat data, atau menampilkan galat koneksi.
import { cloud } from './cloud.js'
import { blankData } from './data/config.js'
import { firstData, forgetLegacyData, setState } from './store.js'
import { navigate, view } from './router.js'
import { notify } from './ui/toast.js'

export const showLogin = (message = '') => {
  view.message = message
  navigate('login', { moveFocus: false })
}

const root = () => document.querySelector('#root')

const showLoading = () => {
  root().innerHTML =
    '<p class="mx-auto max-w-6xl px-4 pt-12 text-sm text-muted-foreground">Memuat data...</p>'
}

const showLoadError = () => {
  root().innerHTML = `
    <div class="mx-auto max-w-md space-y-3 px-4 pt-12 text-center">
      <p class="text-sm text-muted-foreground">Data tidak bisa dimuat. Periksa koneksi internet.</p>
      <button type="button" data-action="retry" class="h-11 border-2 border-foreground bg-primary px-5 text-sm font-extrabold uppercase tracking-wide text-primary-foreground shadow-[3px_3px_0_0_#111]">Coba lagi</button>
      <button type="button" data-action="logout" class="h-11 border-2 border-foreground bg-card px-5 text-sm font-extrabold uppercase tracking-wide shadow-[3px_3px_0_0_#111]">Keluar</button>
    </div>`
}

export const startApp = async () => {
  if (!cloud.loggedIn()) return showLogin()
  showLoading()
  try {
    const data = await cloud.load()
    if (data) {
      setState(data)
    } else {
      const first = firstData()
      if (!(await cloud.store(first))) return startApp()
      setState(first)
      forgetLegacyData()
    }
    navigate('home')
  } catch (error) {
    if (error.status === 401) {
      cloud.logout()
      return showLogin('Sesi berakhir. Silakan masuk lagi.')
    }
    showLoadError()
  }
}

export const login = async (form) => {
  const button = form.querySelector('[type=submit]')
  const message = form.querySelector('#login-message')
  button.disabled = true
  message.textContent = 'Memeriksa...'
  try {
    await cloud.login(form.elements.email.value.trim(), form.elements.password.value)
    await startApp()
  } catch (error) {
    button.disabled = false
    message.textContent =
      error.status === 400
        ? 'Email atau kata sandi salah.'
        : 'Tidak bisa terhubung. Periksa internet lalu coba lagi.'
  }
}

export const logout = () => {
  cloud.logout()
  setState(blankData())
  showLogin()
}

export const refreshAfterExternalChange = () => {
  navigate(view.page, { moveFocus: true })
  notify('Data baru saja diubah dari perangkat lain. Data terbaru sudah dimuat, ulangi perubahan Anda.', true)
}
