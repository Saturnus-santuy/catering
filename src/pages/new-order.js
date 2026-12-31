// Formulir pesanan baru dan edit pesanan, termasuk isi otomatis dari chat pelanggan.
import { getState } from '../store.js'
import { escapeHtml, localDay, percentText, percentValue, rupiah } from '../lib/format.js'
import { downPayment, dpPercent, orderTotal } from '../lib/order.js'
import { icon } from '../lib/icons.js'
import { Button, Card, Field, PageTitle, StatusMessage, inputClass, textareaClass } from '../ui/components.js'

export const itemRow = (item = {}) => `
  <fieldset data-item-row class="space-y-3 border-t-[3px] border-foreground pt-4 first:border-0 first:pt-0">
    <legend class="text-xs font-bold uppercase tracking-wide text-muted-foreground">Rincian menu</legend>
    <label class="block space-y-1.5 text-sm font-semibold">
      <span>Nama menu</span>
      <input name="item" list="catalog" required maxlength="100" placeholder="Pilih atau ketik menu" value="${escapeHtml(item.name ?? '')}" class="${inputClass}">
    </label>
    <div class="grid grid-cols-2 gap-3">
      <label class="block space-y-1.5 text-sm font-semibold">
        <span>Porsi</span>
        <input name="qty" type="number" min="1" max="100000" required value="${item.qty ?? 1}" class="${inputClass}">
      </label>
      <label class="block space-y-1.5 text-sm font-semibold">
        <span>Harga / porsi (Rp)</span>
        <input name="price" type="number" min="0" max="100000000" required placeholder="0" value="${item.price ?? ''}" class="${inputClass}">
      </label>
    </div>
    ${Button({ label: 'Hapus menu', action: 'remove-item', variant: 'link', size: 'sm', className: 'w-fit' })}
  </fieldset>`

const catalog = (menu) =>
  `<datalist id="catalog">${menu
    .map((item) => `<option value="${escapeHtml(item.name)}"></option>`)
    .join('')}</datalist>`

export const renderOrderForm = (order = null) => {
  const state = getState()
  const editing = Boolean(order)
  const items = order?.items?.length ? order.items : [{}]
  const percent = order ? dpPercent(order) : 20
  const amount = order ? downPayment(order) : 0
  return `
    ${PageTitle({
      title: editing ? 'Edit Pesanan' : 'Pesanan Baru',
      copy: editing
        ? 'Ubah data pesanan. Dokumen pesanan ikut diperbarui.'
        : 'Isi data sekali untuk membuat pesanan dan dokumennya.',
      backLabel: 'Kembali',
      backAction: editing ? 'edit-back' : 'home',
    })}
    <form id="order-form" ${editing ? `data-order-id="${escapeHtml(order.id)}"` : ''} data-dp-source="percent" novalidate class="space-y-4">
      ${
        editing
          ? ''
          : Card({
              title: 'Isi Otomatis dari Chat',
              description: 'Tempel chat pelanggan, lalu periksa hasilnya.',
              children: `
          <label class="block space-y-1.5 text-sm font-semibold">
            <span>Tempel chat pelanggan</span>
            <textarea name="chat" maxlength="1500" rows="4" placeholder="Contoh: SD Bina Harapan pesan 100 nasi box @25rb, kirim 5 Januari ke Jl. Contoh"
              class="${textareaClass}"></textarea>
          </label>
          ${Button({ label: 'Isi form otomatis', action: 'read-chat', glyph: 'crown', variant: 'secondary', className: 'mt-3' })}
          ${StatusMessage('chat-status', 'Hapus nomor HP dan data pribadi yang tidak perlu.')}`,
            })
      }

      ${Card({
        title: 'Data Pesanan',
        children: `
          <div class="grid gap-3 sm:grid-cols-2">
            ${Field('Nama pelanggan', `<input name="customer" required maxlength="120" placeholder="Contoh: PT Nusantara Jaya" value="${escapeHtml(order?.customer ?? '')}" class="${inputClass}">`)}
            ${Field('Nomor PO', `<input name="po" required maxlength="50" placeholder="Contoh: PO-025" value="${escapeHtml(order?.po ?? '')}" class="${inputClass}">`)}
          </div>
          <div class="mt-3 space-y-3">
            ${Field('Alamat (jalan, RT/RW)', `<input name="street" required maxlength="150" placeholder="Contoh: Jl. Melati No. 5, RT 02/RW 04" value="${escapeHtml(order?.street ?? order?.address ?? '')}" class="${inputClass}">`)}
            <div class="grid gap-3 sm:grid-cols-2">
              ${Field('Kelurahan/Desa', `<input name="village" required maxlength="60" placeholder="Contoh: Sukamaju" value="${escapeHtml(order?.village ?? '')}" class="${inputClass}">`)}
              ${Field('Kecamatan', `<input name="district" required maxlength="60" placeholder="Contoh: Cibeunying Kidul" value="${escapeHtml(order?.district ?? '')}" class="${inputClass}">`)}
              ${Field('Kota/Kabupaten', `<input name="city" required maxlength="60" placeholder="Contoh: Bandung" value="${escapeHtml(order?.city ?? '')}" class="${inputClass}">`)}
              ${Field('Kode Pos', `<input name="postal" required inputmode="numeric" maxlength="5" placeholder="Contoh: 40121" value="${escapeHtml(order?.postal ?? '')}" class="${inputClass}">`)}
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              ${Field('Tanggal kirim', `<input name="day" type="date" required value="${escapeHtml(order?.day || localDay())}" class="${inputClass}">`)}
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              ${Field('DP (%)', `<input name="dp" type="number" min="0" max="100" step="any" required value="${percentValue(percent)}" class="${inputClass}">`, 'Persentase uang muka dari total pesanan. Isi 0 bila tanpa DP.')}
              ${Field('DP (Rp)', `<input name="dpAmount" type="number" min="0" step="any" required value="${amount}" class="${inputClass}">`, 'Nominal uang muka. Isi salah satu kolom, kolom lain dihitung otomatis.')}
            </div>
          </div>`,
      })}

      ${Card({
        title: 'Daftar Menu',
        children: `
          ${catalog(state.menu)}
          <div id="items" class="space-y-3">${items.map(itemRow).join('')}</div>
          <div class="mt-3">${Button({ label: 'Tambah menu', action: 'add-item', glyph: 'plus', variant: 'secondary' })}</div>
          <div class="mt-4 space-y-2 border-t-[3px] border-foreground pt-3 text-sm font-bold uppercase tracking-wide">
            <div class="flex items-center justify-between">
              <span>Total pesanan</span>
              <output id="order-total" class="font-display text-xl font-extrabold tabular-nums text-foreground">${rupiah(order ? orderTotal(order) : 0)}</output>
            </div>
            <div class="flex items-center justify-between text-muted-foreground">
              <span id="order-dp-label">DP ${percentText(percent)}%</span>
              <output id="order-dp" class="tabular-nums text-foreground">${rupiah(amount)}</output>
            </div>
          </div>`,
      })}

      <label class="flex items-center gap-2 text-sm font-medium">
        <input name="checked" type="checkbox" required class="size-6 border-2 border-foreground accent-foreground">
        Data sudah diperiksa
      </label>
      <button type="submit" class="inline-flex h-12 items-center justify-center gap-2 border-2 border-foreground bg-primary px-6 text-sm font-extrabold uppercase tracking-wide text-primary-foreground shadow-[3px_3px_0_0_#111] transition-transform hover:-translate-y-0.5">
        ${icon('box', 19)} ${editing ? 'Simpan Perubahan' : 'Simpan Pesanan'}
      </button>
    </form>`
}

export const renderNewOrder = () => renderOrderForm()
