// Rincian satu pesanan: status, menu, pembayaran, dan dokumen.
import { ORDER_DOCUMENTS, STAGES } from '../data/config.js'
import { escapeHtml, formatDate, percentText, rupiah } from '../lib/format.js'
import { dueDay, downPayment, dpPercent, orderBalance, orderTotal } from '../lib/order.js'
import { getState } from '../store.js'
import { icon } from '../lib/icons.js'
import { Badge, Button, Card, EmptyState, PageTitle } from '../ui/components.js'
import { getView } from '../router.js'

const steps = (status) => `
  <ol class="flex flex-wrap gap-2">
    ${STAGES.map(
      (stage, index) => `
      <li class="flex flex-1 items-center gap-2 border-2 border-foreground px-3 py-2 text-xs font-bold uppercase tracking-wide ${
        index < status ? 'bg-primary text-primary-foreground' : index === status ? 'bg-secondary text-foreground' : 'bg-card text-muted-foreground'
      }" ${index === status ? 'aria-current="step"' : ''}>
        <span class="grid size-6 place-items-center border-2 border-foreground ${
          index < status ? 'bg-foreground text-primary-foreground' : 'bg-card text-foreground'
        }">${index < status ? icon('check', 15) : index + 1}</span>
        ${stage}
      </li>`,
    ).join('')}
  </ol>`

const moneyRow = (label, value, strong = false) => `
  <li class="flex items-center justify-between gap-3 border-b-2 border-foreground py-2 last:border-0">
    <span class="text-sm text-muted-foreground">${label}</span>
    <strong class="tabular-nums ${strong ? 'font-display text-base font-extrabold text-foreground' : 'text-sm font-bold text-foreground'}">${value}</strong>
  </li>`

const documentButtons = (order) =>
  ORDER_DOCUMENTS.map((doc, index) => {
    const isReceiptLocked = index === 3 && !order.dpPaid && order.status !== 3
    return `<button type="button" data-action="document" data-id="${index}" ${isReceiptLocked ? 'disabled' : ''}
      class="inline-flex h-11 items-center justify-center gap-2 border-2 border-foreground bg-card px-3.5 text-xs font-bold uppercase tracking-wide text-foreground shadow-[3px_3px_0_0_#111] transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-50">
      ${escapeHtml(doc.type)}
    </button>`
  }).join('')

export const renderOrderDetail = () => {
  const { orderId } = getView()
  const order = getState().orders.find((item) => item.id === orderId)

  if (!order) {
    return `${PageTitle({ title: 'Pesanan tidak ditemukan', copy: 'Kembali ke Beranda untuk melihat pesanan lain.', backLabel: 'Kembali', backAction: 'home' })}
      ${EmptyState({ title: 'Data tidak ada', copy: 'Pesanan ini mungkin sudah dihapus atau diganti perangkat lain.' })}`
  }

  return `
    ${PageTitle({
      title: order.customer,
      copy: `${order.po} · Kirim ${formatDate(order.day)}`,
      backLabel: 'Kembali',
      backAction: 'home',
    })}
    <div class="grid gap-4 lg:grid-cols-2">
      <div class="space-y-4">
        ${Card({
          title: 'Status Pesanan',
          children: `
            ${steps(order.status)}
            <div class="mt-4">
              ${
                order.status < 3
                  ? Button({ label: `Ubah status ke ${STAGES[order.status + 1]}`, action: 'advance', glyph: 'arrow' })
                  : Badge(STAGES[3], 3)
              }
            </div>`,
        })}
        ${Card({
          title: 'Rincian Pesanan',
          children: `
            <p class="text-sm text-muted-foreground">${escapeHtml(order.address)}</p>
            <ul class="mt-3">
              ${order.items
                .map(
                  (item) => moneyRow(
                    `${escapeHtml(item.name)} × ${item.qty}`,
                    rupiah(item.qty * item.price),
                  ),
                )
                .join('')}
            </ul>
            <div class="mt-3 flex items-center justify-between border-t-2 border-foreground pt-3 text-sm font-bold">
              <span>Total pesanan</span><strong class="font-display text-lg font-extrabold text-foreground">${rupiah(orderTotal(order))}</strong>
            </div>`,
        })}
      </div>

      <div class="space-y-4">
        ${Card({
          title: 'Pembayaran',
          children: `
            <ul>
              ${moneyRow(`DP ${percentText(dpPercent(order))}%`, rupiah(downPayment(order)))}
              ${moneyRow('Sisa pembayaran', rupiah(orderBalance(order)), true)}
              ${moneyRow('Batas pelunasan', formatDate(dueDay(order)))}
            </ul>
            <div class="mt-3 flex flex-wrap gap-2">
              ${
                order.status > 0 && order.status < 3 && !order.dpPaid
                  ? Button({ label: 'Tandai DP diterima', action: 'dp', variant: 'secondary', size: 'sm' })
                  : ''
              }
              ${
                order.status > 0 && order.status < 3
                  ? Button({ label: 'Salin pesan tagihan', action: 'copy', glyph: 'bill', variant: 'secondary', size: 'sm' })
                  : ''
              }
            </div>`,
        })}
        ${Card({
          title: 'Dokumen Pesanan',
          children: `
            <div class="flex flex-wrap gap-2">${documentButtons(order)}</div>
            ${
              !order.dpPaid && order.status !== 3
                ? '<p class="mt-3 text-xs text-muted-foreground">Kwitansi tersedia setelah pembayaran dicatat.</p>'
                : ''
            }`,
        })}
      </div>
    </div>

    <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-foreground pt-4">
      <p class="text-sm text-muted-foreground">Surat dan invoice ikut terhapus.</p>
      <div class="flex flex-wrap gap-2">
        ${Button({ label: 'Edit pesanan', action: 'edit-order', glyph: 'edit', variant: 'secondary' })}
        <button type="button" data-action="delete-order"
          class="inline-flex h-11 items-center gap-2 border-2 border-foreground bg-card px-4 text-sm font-extrabold uppercase tracking-wide text-destructive shadow-[3px_3px_0_0_#111] transition-transform hover:-translate-y-0.5">
          ${icon('trash', 18)} Hapus pesanan
        </button>
      </div>
    </div>`
}
