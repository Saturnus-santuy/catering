// Satu sumber data aplikasi. Semua perubahan disimpan ke cloud lebih dulu.
import { cloud } from './cloud.js'
import { blankData, LEGACY_STORAGE_KEY } from './data/config.js'

let state = blankData()
let saving = false
let hooks = {}

export const configureStore = (nextHooks) => {
  hooks = { ...hooks, ...nextHooks }
}

export const getState = () => state

export const setState = (next) => {
  state = next
}

// Data awal akun baru: kosong. Data lama di perangkat ini ikut dipindahkan,
// tanpa pesanan contoh.
export const firstData = () => {
  try {
    const legacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY))
    if (!legacy) return blankData()
    return { ...legacy, orders: legacy.orders.filter((order) => !order.id.startsWith('demo-')) }
  } catch {
    return blankData()
  }
}

export const forgetLegacyData = () => localStorage.removeItem(LEGACY_STORAGE_KEY)

export const save = async (next) => {
  if (saving) return false
  saving = true
  hooks.onSavingChange?.(true)
  try {
    if (await cloud.store(next)) {
      state = next
      return true
    }
    // Perangkat lain sudah mengubah data: muat ulang versi server.
    state = (await cloud.load()) || blankData()
    hooks.onConflict?.()
    return false
  } catch (error) {
    if (error.status === 401) hooks.onSessionExpired?.()
    else hooks.onSaveError?.()
    return false
  } finally {
    saving = false
    hooks.onSavingChange?.(false)
  }
}
