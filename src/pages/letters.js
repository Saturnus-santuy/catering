// Surat instansi: buat invoice dari pesanan, atau surat manual dengan AI.
import { LETTER_KINDS, LETTER_TEMPLATES } from '../data/config.js'
import { escapeHtml } from '../lib/format.js'
import { getState } from '../store.js'
import { Button, Card, Field, PageTitle, StatusMessage, inputClass, textareaClass } from '../ui/components.js'

const invoiceShortcut = (orders) => `
  <div class="space-y-3">
    <p class="text-sm text-muted-foreground">Pilih pesanan untuk membuat invoice dengan tabel barang:</p>
    ${
      orders.length
        ? `<div class="flex flex-wrap gap-2">${orders
            .map(
              (order) => `<button type="button" data-action="invoice-of" data-id="${escapeHtml(order.id)}"
                class="inline-flex h-11 items-center gap-2 border-2 border-foreground bg-card px-3.5 text-xs font-bold uppercase tracking-wide shadow-[3px_3px_0_0_#111] hover:bg-secondary">
                ${escapeHtml(order.customer)} · ${escapeHtml(order.po)}</button>`,
            )
            .join('')}</div>`
        : `<p class="text-sm text-muted-foreground">Belum ada pesanan. Masukkan barangnya dulu.</p>
           ${Button({ label: 'Buat Pesanan', action: 'new', glyph: 'plus', variant: 'secondary', size: 'sm' })}`
    }
  </div>`

export const renderLetters = () => {
  const state = getState()
  return `
    ${PageTitle({
      title: 'Surat Instansi',
      copy: 'Buat surat resmi dengan template yang bisa disesuaikan.',
    })}
    <div class="space-y-4">
      ${Card({ title: 'Buat Invoice', children: invoiceShortcut(state.orders) })}
      <form id="letter-form" novalidate>
        ${Card({
          title: 'Data Surat',
          children: `
            <div class="space-y-3">
              ${Field(
                'Jenis surat',
                `<select name="kind" class="${inputClass}">
                  ${LETTER_KINDS.map((kind, index) => `<option value="${index}">${escapeHtml(kind)}</option>`).join('')}
                </select>`,
              )}
              <div class="grid gap-3 sm:grid-cols-2">
                ${Field('Nama instansi', `<input name="recipient" required maxlength="120" placeholder="Contoh: SD Bina Harapan" class="${inputClass}">`)}
                ${Field('Alamat instansi', `<input name="address" required maxlength="250" placeholder="Tulis alamat instansi" class="${inputClass}">`)}
              </div>
              ${Field('Perihal', `<input name="subject" required maxlength="150" value="${escapeHtml(LETTER_KINDS[0])}" class="${inputClass}">`)}
              ${Field(
                'Poin surat untuk AI',
                `<textarea name="poin" maxlength="600" rows="3" placeholder="Contoh: tawarkan snack box untuk acara wisuda bulan Februari, sopan dan singkat" class="${textareaClass}"></textarea>`,
              )}
              ${Button({ label: 'Tulis dengan AI', action: 'ai', glyph: 'crown', variant: 'secondary' })}
              ${StatusMessage('ai-status', 'Jangan tulis data pribadi. Periksa hasilnya sebelum disimpan.')}
              ${Field(
                'Isi surat',
                `<textarea name="body" required maxlength="5000" rows="9" class="${textareaClass}">${escapeHtml(LETTER_TEMPLATES[0])}</textarea>`,
              )}
            </div>`,
        })}
        <div class="mt-4">
          <button type="submit" class="inline-flex h-12 items-center justify-center gap-2 border-2 border-foreground bg-primary px-6 text-sm font-extrabold uppercase tracking-wide text-primary-foreground shadow-[3px_3px_0_0_#111] transition-transform hover:-translate-y-0.5">
            Pratinjau Surat
          </button>
        </div>
      </form>
    </div>`
}
