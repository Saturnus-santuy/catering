// Formulir pesanan baru, termasuk isi otomatis dari chat pelanggan.
import { getState } from '../store.js'
import { escapeHtml, localDay } from '../lib/format.js'
import { icon } from '../lib/icons.js'
import { Button, Card, Field, PageTitle, StatusMessage, inputClass, textareaClass } from '../ui/components.js'

export const itemRow = () => `
  <fieldset data-item-row class="space-y-3 border-t-[3px] border-foreground pt-4 first:border-0 first:pt-0">
    <legend class="text-xs font-bold uppercase tracking-wide text-muted-foreground">Rincian menu</legend>
    <label class="block space-y-1.5 text-sm font-semibold">
      <span>Nama menu</span>
      <input name="item" list="catalog" required maxlength="100" placeholder="Pilih atau ketik menu" class="${inputClass}">
    </label>
    <div class="grid grid-cols-2 gap-3">
      <label class="block space-y-1.5 text-sm font-semibold">
        <span>Porsi</span>
        <input name="qty" type="number" min="1" max="100000" required value="1" class="${inputClass}">
      </label>
      <label class="block space-y-1.5 text-sm font-semibold">
        <span>Harga / porsi (Rp)</span>
        <input name="price" type="number" min="0" max="100000000" required placeholder="0" class="${inputClass}">
      </label>
    </div>
    ${Button({ label: 'Hapus menu', action: 'remove-item', variant: 'link', size: 'sm', className: 'w-fit' })}
  </fieldset>`

const catalog = (menu) =>
  `<datalist id="catalog">${menu
    .map((item) => `<option value="${escapeHtml(item.name)}"></option>`)
    .join('')}</datalist>`

export const renderNewOrder = () => {
  const state = getState()
  return `
    ${PageTitle({
      title: 'Pesanan Baru',
      copy: 'Isi data sekali untuk membuat pesanan dan dokumennya.',
      backLabel: 'Kembali',
      backAction: 'home',
    })}
    <form id="order-form" novalidate class="space-y-4">
      ${Card({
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
      })}

      ${Card({
        title: 'Data Pesanan',
        children: `
          <div class="grid gap-3 sm:grid-cols-2">
            ${Field('Nama pelanggan', `<input name="customer" required maxlength="120" placeholder="Contoh: PT Nusantara Jaya" class="${inputClass}">`)}
            ${Field('Nomor PO', `<input name="po" required maxlength="50" placeholder="Contoh: PO-025" class="${inputClass}">`)}
          </div>
          <div class="mt-3 space-y-3">
            ${Field('Alamat pengiriman', `<input name="address" required maxlength="250" placeholder="Tulis alamat lengkap" class="${inputClass}">`)}
            ${Field('Tanggal kirim', `<input name="day" type="date" required value="${localDay()}" class="${inputClass}">`)}
          </div>`,
      })}

      ${Card({
        title: 'Daftar Menu',
        children: `
          ${catalog(state.menu)}
          <div id="items" class="space-y-3">${itemRow()}</div>
          <div class="mt-3">${Button({ label: 'Tambah menu', action: 'add-item', glyph: 'plus', variant: 'secondary' })}</div>
          <div class="mt-4 flex items-center justify-between border-t-[3px] border-foreground pt-3 text-sm font-bold uppercase tracking-wide">
            <span>Total pesanan</span>
            <output id="order-total" class="font-display text-xl font-extrabold tabular-nums text-foreground">Rp0</output>
          </div>`,
      })}

      <label class="flex items-center gap-2 text-sm font-medium">
        <input name="checked" type="checkbox" required class="size-6 border-2 border-foreground accent-foreground">
        Data sudah diperiksa
      </label>
      <button type="submit" class="inline-flex h-12 items-center justify-center gap-2 border-2 border-foreground bg-primary px-6 text-sm font-extrabold uppercase tracking-wide text-primary-foreground shadow-[3px_3px_0_0_#111] transition-transform hover:-translate-y-0.5">
        ${icon('box', 19)} Simpan Pesanan
      </button>
    </form>`
}
