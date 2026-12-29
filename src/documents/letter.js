// Menyusun surat, invoice, dan dokumen pesanan, lalu membuat pratinjaunya.
import { brand, ORDER_DOCUMENTS, ROMAN_MONTHS } from '../data/config.js'
import { escapeHtml, formatDate, localDay, rupiah, uid } from '../lib/format.js'
import { downPayment, dueDay, orderBalance, orderTotal } from '../lib/order.js'
import { Button } from '../ui/components.js'

export const makeLetter = (state, data) => ({
  ...data,
  id: uid(),
  day: localDay(),
  sender: { ...state.business },
})

// Nomor urut per kode dan tahun, contoh: 001/SPH/AP/I/2027.
export const nextLetterNumber = (state, code) => {
  const now = new Date()
  const year = now.getFullYear()
  const sequenceKey = `${code}-${year}`
  const number = (state.seq?.[sequenceKey] || 0) + 1
  const month = ROMAN_MONTHS[now.getMonth()]
  return {
    no: `${String(number).padStart(3, '0')}/${code}/${brand.initials}/${month}/${year}`,
    seq: { ...state.seq, [sequenceKey]: number },
  }
}

const orderIntros = [
  'Dengan hormat, berikut penawaran katering kami.',
  'Mohon diterima pesanan berikut.',
  'Berikut tagihan pesanan Anda.',
  'Telah diterima pembayaran untuk pesanan berikut.',
]

const orderSummaries = (order) => [
  [['Total penawaran', rupiah(orderTotal(order))], ['DP 20% saat deal', rupiah(downPayment(order))]],
  [],
  [
    ['Total', rupiah(orderTotal(order))],
    ['DP 20%', rupiah(downPayment(order))],
    ['DP diterima', rupiah(order.dpPaid ? downPayment(order) : 0)],
    ['Sisa tagihan', rupiah(orderBalance(order))],
  ],
  [
    ['Total pesanan', rupiah(orderTotal(order))],
    ['Pembayaran diterima', rupiah(order.status === 3 ? orderTotal(order) : downPayment(order))],
    ['Keterangan', order.status === 3 ? 'Lunas' : 'Uang muka 20%'],
  ],
]

const orderNotes = (order) => [
  `Pelunasan pada hari kirim, paling lambat ${formatDate(dueDay(order))}.`,
  'Mohon periksa jumlah dan kondisi pesanan saat diterima.',
  `Batas pelunasan: ${formatDate(dueDay(order))}.`,
  'Terima kasih.',
]

export const buildOrderLetter = (state, order, index, meta) => {
  const type = ORDER_DOCUMENTS[index].type
  const isInvoice = index === 2
  const bankLine = state.business.bank ? `Pembayaran transfer ke: ${state.business.bank}\n` : ''

  const letter = makeLetter(state, {
    kind: type,
    subject: `${type} — ${order.po}`,
    recipient: order.customer,
    address: order.address,
    body: `${orderIntros[index]}\nNomor PO: ${order.po}\nTanggal kirim: ${formatDate(order.day)}`,
    rows: order.items,
    summary: orderSummaries(order)[index],
    note: orderNotes(order)[index],
  })

  return {
    ...letter,
    ...(isInvoice && {
      subject: 'INVOICE',
      body: `Nomor PO: ${order.po}\nTanggal kirim: ${formatDate(order.day)}`,
      note: `${bankLine}Batas pelunasan: ${formatDate(dueDay(order))}.`,
    }),
    ...meta,
  }
}

const tableColumns = ['No', 'Nama Menu', 'Jumlah', 'Harga Satuan', 'Subtotal']

// Surat jalan tidak menampilkan harga.
export const letterTableRows = (letter) => {
  const withPrice = letter.kind !== 'Surat Jalan'
  const header = withPrice ? tableColumns : tableColumns.slice(0, 3)
  const body = letter.rows.map((item, index) =>
    [
      String(index + 1),
      item.name,
      `${item.qty} porsi`,
      rupiah(item.price),
      rupiah(item.qty * item.price),
    ].slice(0, withPrice ? 5 : 3),
  )
  return [header, ...body]
}

export const recipientLabel = (letter) =>
  letter.kind === 'Invoice' && letter.rows ? 'Ditagihkan kepada:' : 'Kepada Yth.'

export const letterPlaceAndDate = (letter) =>
  `${letter.sender.city ? `${letter.sender.city}, ` : ''}${formatDate(letter.day)}`

export const letterSigners = (letter) => [
  ...(letter.kind === 'Surat Jalan' ? [['Penerima,', '(........................)', '']] : []),
  ['Hormat kami,', letter.sender.signer || '(........................)', letter.sender.role || letter.sender.name],
]

const summaryRows = (letter) =>
  letter.summary
    .map(
      ([label, value]) => `
      <p class="flex justify-between gap-4 text-sm">
        <span class="text-muted-foreground">${escapeHtml(label)}</span>
        <strong class="tabular-nums">${escapeHtml(value)}</strong>
      </p>`,
    )
    .join('')

const dataTable = (letter) => `
  <div class="overflow-x-auto">
    <table class="paper-table tabular-nums">
      <tbody>
        ${letterTableRows(letter)
          .map(
            (row, rowIndex) => `
          <tr>${row
            .map((cell) =>
              rowIndex === 0
                ? `<th>${escapeHtml(cell)}</th>`
                : `<td>${escapeHtml(cell)}</td>`,
            )
            .join('')}</tr>`,
          )
          .join('')}
      </tbody>
    </table>
  </div>
  <div class="mt-3 space-y-1">${summaryRows(letter)}</div>`

const signatureBlock = (letter) => `
  <div class="mt-10 flex flex-wrap justify-end gap-6">
    ${letterSigners(letter)
      .map(
        ([title, name, role]) => `
      <div class="min-w-40">
        <p class="text-sm">${escapeHtml(title)}</p>
        <strong class="mt-14 block text-sm">${escapeHtml(name)}</strong>
        <p class="text-xs text-muted-foreground">${escapeHtml(role)}</p>
      </div>`,
      )
      .join('')}
  </div>`

// Isi dialog pratinjau. `archived` menentukan tombol simpan atau hapus.
export const letterPreview = ({ letter, archived }) => `
  <div class="sticky top-0 z-10 flex items-center justify-between gap-3 border-b-[3px] border-foreground bg-card px-5 py-3">
    <h2 id="preview-title" class="font-display text-lg font-extrabold text-foreground">Pratinjau Surat</h2>
    <button type="button" data-action="close-preview" aria-label="Tutup pratinjau"
      class="grid size-11 place-items-center border-2 border-foreground bg-card text-foreground hover:bg-secondary">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </button>
  </div>

  <article class="px-5 py-6 sm:px-8">
    <header class="flex items-center gap-3 border-b-[3px] border-foreground pb-3">
      <img src="${brand.logo}" alt="" width="700" height="304" class="h-14 w-auto object-contain">
      <div class="min-w-0">
        <strong class="block font-display text-lg font-extrabold text-foreground">${escapeHtml(letter.sender.name)}</strong>
        <p class="text-xs text-muted-foreground">${escapeHtml(letter.sender.address)}<br>${escapeHtml(letter.sender.contact)}</p>
      </div>
    </header>

    <p class="mt-4 text-right text-sm">${escapeHtml(letterPlaceAndDate(letter))}</p>
    <h3 class="mt-4 font-display text-xl font-extrabold text-foreground">${escapeHtml(letter.subject)}</h3>
    ${letter.no ? `<p class="text-sm text-muted-foreground">Nomor: ${escapeHtml(letter.no)}</p>` : ''}
    <p class="mt-3 text-sm"><strong>${recipientLabel(letter)}</strong> ${escapeHtml(letter.recipient)}<br>${escapeHtml(letter.address)}</p>
    <p class="mt-3 whitespace-pre-line text-sm leading-relaxed">${escapeHtml(letter.body)}</p>
    ${letter.rows ? `<div class="mt-4">${dataTable(letter)}</div>` : ''}
    ${letter.note ? `<p class="mt-3 whitespace-pre-line text-sm leading-relaxed">${escapeHtml(letter.note)}</p>` : ''}
    ${signatureBlock(letter)}
  </article>

  <div class="flex flex-wrap items-center gap-2 border-t-[3px] border-foreground px-5 py-4">
    ${archived ? '' : Button({ label: 'Simpan ke Arsip', action: 'save-letter', glyph: 'archive', variant: 'secondary' })}
    ${Button({ label: 'Simpan Gambar', action: 'image', glyph: 'download' })}
    ${archived ? Button({ label: 'Hapus dari Riwayat', action: 'delete-letter', variant: 'link' }) : ''}
  </div>
  <p id="preview-feedback" role="status" class="px-5 pb-4 text-sm text-muted-foreground"></p>`
