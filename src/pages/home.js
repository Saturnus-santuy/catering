// Beranda: sapaan, ringkasan usaha, daftar pesanan, dan akses cepat.
import { brand, STAGES } from '../data/config.js'
import { getState } from '../store.js'
import { escapeHtml, formatDate, rupiah } from '../lib/format.js'
import { icon } from '../lib/icons.js'
import { isActive, needsBill, orderBalance, orderTotal } from '../lib/order.js'
import { Badge, Button, Card, EmptyState, IconTile, cn } from '../ui/components.js'
import { highlightLastWord } from '../ui/layout.js'
import { getView } from '../router.js'

const filters = {
  recent: 'Pesanan Terbaru',
  active: 'Pesanan Aktif',
  bills: 'Perlu Ditagih',
  unpaid: 'Belum Lunas',
  all: 'Semua Pesanan',
}

const orderRow = (order) => `
  <button type="button" data-action="order" data-id="${escapeHtml(order.id)}"
    class="flex w-full items-center gap-3 border-b-2 border-foreground px-1 py-3 text-left transition-colors last:border-0 hover:bg-secondary">
    ${IconTile('bag', 'gold')}
    <span class="min-w-0 flex-1">
      <strong class="block truncate text-sm text-foreground">${escapeHtml(order.customer)}</strong>
      <small class="text-xs text-muted-foreground">${escapeHtml(order.po)} · ${formatDate(order.day)}</small>
    </span>
    <span class="hidden sm:block">${Badge(STAGES[order.status], order.status)}</span>
    <strong class="w-24 shrink-0 text-right text-sm font-bold tabular-nums text-foreground">${rupiah(orderTotal(order))}</strong>
    <span class="text-muted-foreground">${icon('chevron', 17)}</span>
  </button>`

const statCard = ({ glyph, tone, title, value, copy, target, active }) => `
  <button type="button" data-action="filter" data-id="${target}" aria-pressed="${active}"
    class="${cn(
      'flex items-center gap-3 border-2 border-foreground p-4 text-left shadow-[4px_4px_0_0_#111] transition-transform hover:-translate-y-0.5',
      active ? 'bg-secondary' : 'bg-card',
    )}">
    ${IconTile(glyph, tone)}
    <span class="min-w-0">
      <span class="block text-xs font-bold uppercase tracking-wide text-muted-foreground">${title}</span>
      <strong class="block truncate font-display text-xl font-extrabold tabular-nums text-foreground">${value}</strong>
      <small class="text-xs text-muted-foreground">${copy}</small>
    </span>
  </button>`

const shortcut = ({ label, copy, glyph, action, tone }) => `
  <button type="button" data-action="${action}"
    class="flex w-full items-center gap-3 border-2 border-foreground bg-card p-3 text-left shadow-[3px_3px_0_0_#111] transition-colors hover:bg-secondary">
    ${IconTile(glyph, tone)}
    <span class="flex-1">
      <strong class="block text-sm text-foreground">${label}</strong>
      <small class="text-xs text-muted-foreground">${copy}</small>
    </span>
    <span class="text-muted-foreground">${icon('chevron', 18)}</span>
  </button>`

const hero = (businessName) => `
  <section class="relative overflow-hidden border-[3px] border-foreground bg-primary px-5 py-8 text-primary-foreground shadow-[8px_8px_0_0_#111] sm:px-9 sm:py-10">
    <div class="relative z-10 flex max-w-xl flex-col items-start gap-4">
      <h1 tabindex="-1" class="font-display text-4xl font-extrabold leading-[1.05] text-primary-foreground outline-none sm:text-5xl">
        ${highlightLastWord(businessName)}
      </h1>
      <p class="border-t-2 border-secondary pt-3 text-base font-semibold text-primary-foreground">
        Kelola pesanan dan surat katering.
      </p>
      ${Button({ label: 'Buat Pesanan Baru', action: 'new', glyph: 'plus', variant: 'gold', size: 'lg' })}
    </div>
    ${
      businessName === brand.name
        ? `<img src="${brand.logo}" alt="" width="700" height="304"
             class="pointer-events-none absolute right-[6%] top-1/2 hidden w-[32%] max-w-[300px] -translate-y-1/2 object-contain object-center lg:block">`
        : ''
    }
  </section>`

export const renderHome = () => {
  const state = getState()
  const { filter } = getView()
  const activeOrders = state.orders.filter(isActive)
  const unpaidOrders = activeOrders.filter((order) => order.status > 0)
  const bills = activeOrders.filter(needsBill)
  const visible = {
    bills,
    active: activeOrders,
    unpaid: unpaidOrders,
    all: state.orders,
    recent: state.orders.slice(0, 3),
  }[filter] || state.orders.slice(0, 3)

  const stats = [
    { glyph: 'box', tone: 'rose', title: 'Pesanan Aktif', value: activeOrders.length, copy: 'Pesanan dalam proses', target: 'active' },
    { glyph: 'bill', tone: 'gold', title: 'Perlu Ditagih', value: bills.length, copy: 'Pesanan menunggu pembayaran', target: 'bills' },
    {
      glyph: 'wallet',
      tone: 'rose',
      title: 'Belum Lunas',
      value: rupiah(unpaidOrders.reduce((sum, order) => sum + orderBalance(order), 0)),
      copy: 'Total sisa pembayaran',
      target: 'unpaid',
    },
  ]

  return `
    ${hero(state.business.name || brand.name)}
    <section aria-labelledby="summary-title" class="mt-8">
      <div class="mb-4 text-center">
        <h2 id="summary-title" class="font-display text-2xl font-extrabold text-foreground">Ringkasan Usaha</h2>
        <p class="text-sm text-muted-foreground">Pantau pesanan dan pembayaran Anda.</p>
      </div>
      <div class="grid gap-3 sm:grid-cols-3">
        ${stats.map((stat) => statCard({ ...stat, active: filter === stat.target })).join('')}
      </div>
    </section>

    <div class="mt-6 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      ${Card({
        id: 'orders-panel',
        title: filters[filter] || filters.recent,
        description: 'Lihat perkembangan pesanan katering.',
        actions: Button({
          label: filter === 'recent' ? 'Lihat Semua' : 'Kembali',
          action: filter === 'recent' ? 'all' : 'recent',
          glyph: filter === 'recent' ? 'arrow' : '',
          variant: 'link',
          size: 'sm',
        }),
        children: visible.length
          ? `<div>${visible.map(orderRow).join('')}</div>`
          : EmptyState({ title: 'Belum ada pesanan di sini', copy: 'Pesanan yang sesuai akan muncul di sini.', glyph: 'box' }),
      })}
      <aside class="min-w-0 border-2 border-foreground bg-card p-5 shadow-[6px_6px_0_0_#111]">
        <div class="mb-4">
          <h2 class="font-display text-xl font-bold text-primary">Akses Cepat</h2>
          <p class="text-sm text-muted-foreground">Surat dan dokumen usaha Anda.</p>
        </div>
        <div class="space-y-2">
          ${shortcut({ label: 'Buat Surat Instansi', copy: 'Gunakan template siap pakai', glyph: 'file', action: 'letters', tone: 'rose' })}
          ${shortcut({ label: 'Riwayat Surat Keluar', copy: 'Cari surat dan invoice', glyph: 'archive', action: 'archive', tone: 'gold' })}
        </div>
        <div class="mt-5 flex gap-3 text-sm">
          <span class="text-primary">${icon('info', 20)}</span>
          <div>
            <strong class="block text-foreground">Pengingat pembayaran</strong>
            <p class="text-muted-foreground">DP 20% saat deal. Pelunasan pada hari kirim, paling lambat H+1.</p>
          </div>
        </div>
      </aside>
    </div>`
}
