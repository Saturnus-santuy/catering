// Titik masuk aplikasi: siapkan simpan data, pasang peristiwa, buka sesi.
import { configureStore } from './store.js'
import { bindEvents } from './app.js'
import { refreshAfterExternalChange, showLogin, startApp } from './session.js'
import { notify } from './ui/toast.js'
import { setSaving } from './ui/saving.js'
import { initNetwork, syncNetwork } from './ui/network.js'

configureStore({
  onSavingChange: setSaving,
  onConflict: refreshAfterExternalChange,
  onSessionExpired: () => showLogin('Sesi berakhir. Silakan masuk lagi.'),
  onSaveError: () => {
    syncNetwork()
    notify('Data gagal disimpan. Periksa koneksi internet lalu coba lagi.', true)
  },
})

bindEvents()
initNetwork()
startApp()
