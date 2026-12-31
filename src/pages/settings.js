// Pengaturan: data usaha, menu dan harga, cadangan, dan keluar akun.
import { escapeHtml, rupiah } from '../lib/format.js'
import { getState } from '../store.js'
import { Button, Card, Field, PageTitle, inputClass } from '../ui/components.js'

const menuList = (menu) =>
  menu.length
    ? `<ul class="mb-4 divide-y-2 divide-foreground">${menu
        .map(
          (item, index) => `
          <li class="flex items-center justify-between gap-3 py-2">
            <span class="min-w-0">
              <span class="block truncate text-sm">${escapeHtml(item.name)}</span>
              <small class="text-xs text-muted-foreground">${rupiah(item.price)}</small>
            </span>
            <button type="button" data-action="edit-menu" data-id="${index}"
              class="inline-flex h-11 items-center border-2 border-foreground bg-card px-3 text-xs font-bold uppercase tracking-wide hover:bg-secondary">Edit</button>
          </li>`,
        )
        .join('')}</ul>`
    : '<p class="mb-4 text-sm text-muted-foreground">Belum ada menu.</p>'

export const renderSettings = () => {
  const state = getState()
  const business = state.business
  const textField = (name, label, value, attributes = '') =>
    Field(label, `<input name="${name}" value="${escapeHtml(value || '')}" class="${inputClass}" ${attributes}>`)

  return `
    ${PageTitle({ title: 'Pengaturan', copy: 'Kelola data usaha, menu, dan cadangan Anda.' })}
    <div class="mb-4">${Button({ label: 'Keluar dari akun', action: 'logout', glyph: 'logout', variant: 'secondary', size: 'sm' })}</div>
    <div class="grid gap-4 lg:grid-cols-2">
      <form id="business-form" novalidate>
        ${Card({
          title: 'Data Usaha',
          children: `
            <div class="space-y-3">
              ${textField('name', 'Nama katering', business.name, 'required maxlength="80"')}
              ${textField('street', 'Alamat usaha (jalan, RT/RW)', business.street ?? business.address, 'required maxlength="150"')}
              <div class="grid gap-3 sm:grid-cols-2">
                ${textField('village', 'Kelurahan/Desa', business.village, 'maxlength="60"')}
                ${textField('district', 'Kecamatan', business.district, 'maxlength="60"')}
                ${textField('city', 'Kota/Kabupaten', business.city, 'maxlength="60"')}
                ${textField('postal', 'Kode Pos', business.postal, 'inputmode="numeric" maxlength="5"')}
              </div>
              ${textField('contact', 'Kontak usaha', business.contact, 'required maxlength="120"')}
              ${textField('signer', 'Nama penanda tangan', business.signer, 'maxlength="80"')}
              ${textField('role', 'Jabatan', business.role, 'maxlength="60"')}
              ${textField('bank', 'Rekening untuk invoice', business.bank, 'maxlength="120" placeholder="BCA 123456 a.n. Nama"')}
            </div>
            <button type="submit" class="mt-4 inline-flex h-11 items-center justify-center border-2 border-foreground bg-primary px-5 text-sm font-extrabold uppercase tracking-wide text-primary-foreground shadow-[3px_3px_0_0_#111] transition-transform hover:-translate-y-0.5">
              Simpan Data Usaha
            </button>`,
        })}
      </form>

      <div class="space-y-4">
        ${Card({
          title: 'Menu dan Harga',
          children: `
            ${menuList(state.menu)}
            <form id="menu-form" novalidate class="space-y-3 border-t-2 border-foreground pt-4">
              <input type="hidden" name="index" value="">
              ${Field('Nama menu', `<input name="name" required maxlength="100" class="${inputClass}">`)}
              ${Field('Harga per porsi (Rp)', `<input name="price" type="number" min="0" max="100000000" required class="${inputClass}">`)}
              <button type="submit" class="inline-flex h-11 items-center justify-center border-2 border-foreground bg-primary px-5 text-sm font-extrabold uppercase tracking-wide text-primary-foreground shadow-[3px_3px_0_0_#111] transition-transform hover:-translate-y-0.5">
                Simpan Menu
              </button>
            </form>`,
        })}
        ${Card({
          title: 'Cadangan Data',
          description:
            'Data tersimpan online di akun Anda. Unduh salinan pesanan, arsip surat, dan pengaturan untuk cadangan.',
          children: Button({ label: 'Unduh Cadangan', action: 'backup', glyph: 'download', variant: 'secondary' }),
        })}
      </div>
    </div>`
}
