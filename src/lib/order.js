// Hitungan uang dan status pesanan. Semua angka dihitung, tidak disimpan.
import { localDay } from './format.js'

export const orderTotal = (order) =>
  order.items.reduce((sum, item) => sum + item.qty * item.price, 0)

// Persen DP diisi per pesanan. Pesanan lama tanpa isian memakai 20%.
export const dpPercent = (order) =>
  Number.isFinite(order.dpPercent) ? order.dpPercent : 20

export const downPayment = (order) => Math.round((orderTotal(order) * dpPercent(order)) / 100)

export const orderBalance = (order) =>
  order.status === 3 ? 0 : orderTotal(order) - (order.dpPaid ? downPayment(order) : 0)

export const dueDay = (order) => localDay(1, `${order.day}T12:00:00`)

// Pesanan yang perlu ditagih: DP setelah deal, atau pelunasan saat hari kirim tiba.
export const needsBill = (order) =>
  (order.status === 1 && !order.dpPaid) ||
  (order.status >= 1 && order.status < 3 && order.day <= localDay())

export const isActive = (order) => order.status < 3
