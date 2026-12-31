// Satu penangan peristiwa untuk seluruh aplikasi (delegasi di document).
import { cloud } from './cloud.js'
import {
  LETTER_KIND_CODES,
  LETTER_KINDS,
  LETTER_TEMPLATES,
  ORDER_DOCUMENTS,
} from './data/config.js'
import { downloadFile, escapeHtml, localDay, percentText, percentValue, rupiah, uid } from './lib/format.js'
import { downPayment, orderBalance } from './lib/order.js'
import { icon } from './lib/icons.js'
import { getState, save } from './store.js'
import { getView, navigate, render } from './router.js'
import {
  buildOrderLetter,
  letterPreview,
  makeLetter,
  nextLetterNumber,
} from './documents/letter.js'
import { downloadLetterImage, downloadLetterPdf } from './documents/image.js'
import {
  archiveRows,
  resetArchiveFilters,
  setArchiveFilter,
} from './pages/archive.js'
import { itemRow } from './pages/new-order.js'
import { notify } from './ui/toast.js'
import { runBusy } from './ui/saving.js'
import { login, logout, startApp } from './session.js'

let currentLetter = null

const orderInView = () => getState().orders.find((order) => order.id === getView().orderId)
const previewDialog = () => document.querySelector('#preview')

const setStatus = (id, text) => {
  const element = document.querySelector(`#${id}`)
  if (element) element.textContent = text
}

// `source` menandai kolom DP yang terakhir diisi: 'percent', 'amount', atau '' (hitung ulang).
const updateOrderTotal = (source = '') => {
  const form = document.querySelector('#order-form')
  const output = document.querySelector('#order-total')
  if (!form || !output) return
  const total = [...form.querySelectorAll('[data-item-row]')].reduce((sum, row) => {
    const qty = Number(row.querySelector('[name=qty]').value) || 0
    const price = Number(row.querySelector('[name=price]').value) || 0
    return sum + qty * price
  }, 0)
  output.value = rupiah(total)
  if (source) form.dataset.dpSource = source
  const percentInput = form.querySelector('[name=dp]')
  const amountInput = form.querySelector('[name=dpAmount]')
  const byAmount = form.dataset.dpSource === 'amount'
  let percent = Math.min(100, Math.max(0, Number(percentInput?.value) || 0))
  let amount = Math.round((total * percent) / 100)
  if (byAmount) {
    amount = Math.min(total, Math.max(0, Math.round(Number(amountInput?.value) || 0)))
    percent = total > 0 ? Math.min(100, (amount / total) * 100) : 0
    if (percentInput) percentInput.value = percentValue(percent)
  } else if (amountInput) {
    amountInput.value = amount
  }
  const dpOutput = document.querySelector('#order-dp')
  if (dpOutput) dpOutput.value = rupiah(amount)
  const dpLabel = document.querySelector('#order-dp-label')
  if (dpLabel) dpLabel.textContent = `DP ${percentText(percent)}%`
}

// Isi kotak dialog dengan pratinjau surat, lalu buka.
const showPreview = (letter) => {
  currentLetter = letter
  const dialog = previewDialog()
  const archived = getState().letters.some((item) => item.id === letter.id)
  dialog.innerHTML = letterPreview({ letter, archived })
  if (!dialog.open) dialog.showModal()
}

const letterFingerprint = (letter) =>
  JSON.stringify([letter.body, letter.rows, letter.summary, letter.note, letter.sender])

// Nomor surat dibuat sekali per dokumen, lalu disimpan di pesanan.
const openOrderDocument = async (order, index) => {
  let meta = order.docs?.[index]
  if (!meta) {
    const { no, seq } = nextLetterNumber(getState(), ORDER_DOCUMENTS[index].code)
    meta = { no, day: localDay() }
    const saved = await save({
      ...getState(),
      seq,
      orders: getState().orders.map((item) =>
        item.id === order.id ? { ...item, docs: { ...item.docs, [index]: meta } } : item,
      ),
    })
    if (!saved) return
  }

  const current = getState().orders.find((item) => item.id === order.id)
  if (!current) return
  const id = `${current.id}-${index}${index === 3 && current.status === 3 ? '-lunas' : ''}`
  const letter = { ...buildOrderLetter(getState(), current, index, meta), id }
  const existing = getState().letters.find((item) => item.id === id)

  if (!existing || letterFingerprint(existing) !== letterFingerprint(letter)) {
    const saved = await save({
      ...getState(),
      letters: [letter, ...getState().letters.filter((item) => item.id !== id)],
    })
    if (!saved) return
  }
  showPreview(letter)
}

const togglePassword = (button) => {
  const input = button.form.elements.password
  const show = input.type === 'password'
  input.type = show ? 'text' : 'password'
  button.setAttribute('aria-pressed', String(show))
  button.setAttribute('aria-label', `${show ? 'Sembunyikan' : 'Tampilkan'} kata sandi`)
}

const advanceOrder = async (action) => {
  const order = orderInView()
  if (!order) return
  const saved = await save({
    ...getState(),
    orders: getState().orders.map((item) =>
      item.id === order.id
        ? {
            ...item,
            ...(action === 'dp' ? { dpPaid: true } : { status: Math.min(3, item.status + 1) }),
          }
        : item,
    ),
  })
  if (!saved) return
  render({ moveFocus: true })
  notify(action === 'dp' ? 'DP sudah dicatat.' : 'Status pesanan diperbarui.')
}

const billMessage = (order) => {
  const collectingDp = order.status === 1 && !order.dpPaid && order.day > localDay()
  const amount = rupiah(collectingDp ? downPayment(order) : orderBalance(order))
  const due = collectingDp
    ? ' saat pesanan disepakati'
    : `, paling lambat ${new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${localDay(1, `${order.day}T12:00:00`)}T12:00:00`))}`
  return `Yth. ${order.customer}, pengingat ${collectingDp ? 'DP' : 'pelunasan'} pesanan ${order.po} sebesar ${amount}${due}. Terima kasih — ${getState().business.name}.`
}

const copyBill = async (order) => {
  const message = billMessage(order)
  try {
    await navigator.clipboard.writeText(message)
    notify('Pesan tagihan disalin.')
  } catch {
    const dialog = previewDialog()
    dialog.innerHTML = `
      <div class="flex items-center justify-between gap-3 border-b-[3px] border-foreground px-5 py-3">
        <h2 id="preview-title" class="font-display text-lg font-extrabold text-foreground">Salin Pesan Tagihan</h2>
        <button type="button" data-action="close-preview" aria-label="Tutup pesan"
          class="grid size-11 place-items-center border-2 border-foreground bg-card text-foreground hover:bg-secondary">${icon('close', 20)}</button>
      </div>
      <div class="p-5">
        <label class="block space-y-1.5 text-sm font-bold">
          <span>Penyalinan otomatis tidak tersedia. Salin teks berikut.</span>
          <textarea rows="5" readonly class="w-full border-2 border-foreground bg-card p-3 text-sm">${escapeHtml(message)}</textarea>
        </label>
      </div>`
    dialog.showModal()
    dialog.querySelector('textarea').select()
  }
}

const readCustomerChat = async (button) => {
  const form = button.form
  if (!form.elements.chat.value.trim()) {
    setStatus('chat-status', 'Tempel chat pelanggan dulu.')
    return
  }
  button.disabled = true
  setStatus('chat-status', 'AI sedang membaca chat...')
  try {
    const { pesanan } = await cloud.ai({
      mode: 'pesanan',
      chat: form.elements.chat.value,
      hariIni: localDay(),
      menu: getState().menu.map((item) => item.name),
    })
    form.elements.customer.value = pesanan.customer || ''
    form.elements.street.value = pesanan.street || pesanan.address || ''
    form.elements.village.value = pesanan.village || ''
    form.elements.district.value = pesanan.district || ''
    form.elements.city.value = pesanan.city || ''
    form.elements.postal.value = pesanan.postal || ''
    form.elements.day.value = pesanan.day || ''
    if (!form.elements.po.value) {
      const lastNumber = Math.max(
        0,
        ...getState().orders.map((order) => Number(order.po.match(/\d+$/)?.[0] || 0)),
      )
      form.elements.po.value = `PO-${String(lastNumber + 1).padStart(3, '0')}`
    }

    const items = pesanan.items?.length ? pesanan.items : [{}]
    document.querySelector('#items').innerHTML = items.map(itemRow).join('')
    document.querySelectorAll('[data-item-row]').forEach((row, index) => {
      const item = items[index]
      row.querySelector('[name=item]').value = item.name || ''
      row.querySelector('[name=qty]').value = item.qty || ''
      row.querySelector('[name=price]').value =
        item.price || getState().menu.find((menuItem) => menuItem.name === item.name)?.price || ''
    })
    form.elements.checked.checked = false
    updateOrderTotal()
    setStatus('chat-status', 'Form terisi. Periksa semuanya, lengkapi yang kosong, lalu simpan.')
  } catch (error) {
    setStatus('chat-status', error.message)
  } finally {
    button.disabled = false
  }
}

const writeLetterWithAi = async (button) => {
  const form = button.form
  const { poin, body, kind } = form.elements
  if (!poin.value.trim()) {
    setStatus('ai-status', 'Isi poin suratnya dulu.')
    poin.focus()
    return
  }
  button.disabled = true
  setStatus('ai-status', 'AI sedang menulis...')
  try {
    body.value = (await cloud.ai({ jenis: LETTER_KINDS[kind.value], poin: poin.value })).teks
    setStatus('ai-status', 'Draf selesai. Periksa dan koreksi isi surat di bawah.')
  } catch (error) {
    setStatus('ai-status', error.message)
  } finally {
    button.disabled = false
  }
}

const removeItemRow = (button) => {
  if (document.querySelectorAll('[data-item-row]').length === 1) {
    notify('Pesanan harus memiliki minimal satu menu.', true)
    return
  }
  button.closest('[data-item-row]').remove()
  updateOrderTotal()
  document.querySelector('[data-action=add-item]')?.focus()
}

const addItemRow = () => {
  const items = document.querySelector('#items')
  items.insertAdjacentHTML('beforeend', itemRow())
  items.lastElementChild.querySelector('input').focus()
}

const deleteArchivedLetter = async () => {
  if (!currentLetter) return
  const label = `${currentLetter.subject} (${currentLetter.no || currentLetter.recipient})`
  if (!confirm(`Hapus ${label} dari riwayat?`)) return
  const saved = await save({
    ...getState(),
    letters: getState().letters.filter((letter) => letter.id !== currentLetter.id),
  })
  if (!saved) return
  previewDialog().close()
  render({ moveFocus: true })
  notify('Dihapus dari riwayat.')
}

const deleteOrder = async () => {
  const order = orderInView()
  if (!order) return
  const label = `${order.customer} (${order.po})`
  if (!confirm(`Hapus pesanan ${label}? Surat dan invoice pesanan ini ikut terhapus.`)) return
  const saved = await save({
    ...getState(),
    orders: getState().orders.filter((item) => item.id !== order.id),
    letters: getState().letters.filter((letter) => !letter.id.startsWith(`${order.id}-`)),
  })
  if (!saved) return
  navigate('home')
  notify('Pesanan dihapus.')
}

const saveLetterToArchive = async () => {
  const saved = await save({
    ...getState(),
    letters: [currentLetter, ...getState().letters],
  })
  if (!saved) {
    setStatus('preview-feedback', 'Surat gagal disimpan.')
    return
  }
  showPreview(currentLetter)
  document.querySelector('[data-action=image]')?.focus()
  setStatus('preview-feedback', 'Surat tersimpan di Arsip Surat.')
}

const saveLetterImage = async () => {
  setStatus('preview-feedback', 'Membuat gambar...')
  try {
    await downloadLetterImage(currentLetter)
    setStatus('preview-feedback', 'Gambar siap diunduh.')
  } catch {
    setStatus('preview-feedback', 'Gambar gagal dibuat. Coba lagi.')
  }
}

const saveLetterPdf = async () => {
  setStatus('preview-feedback', 'Membuat PDF...')
  try {
    await downloadLetterPdf(currentLetter)
    setStatus('preview-feedback', 'PDF siap diunduh.')
  } catch {
    setStatus('preview-feedback', 'PDF gagal dibuat. Coba lagi.')
  }
}

const refreshArchive = () => {
  const results = document.querySelector('#archive-results')
  if (results) results.innerHTML = archiveRows()
}

const resetArchive = () => {
  resetArchiveFilters()
  render()
  document.querySelector('#archive-search')?.focus()
}

const busyActions = new Set([
  'save-letter',
  'delete-order',
  'delete-letter',
  'advance',
  'dp',
  'image',
  'pdf',
  'backup',
])

// Aksi yang menulis data: tombol menampilkan pemutar sampai selesai.
const onDocumentClick = async (event) => {
  const button = event.target.closest('[data-action]')
  if (!button) return
  const { action, id } = button.dataset
  const run = () => handleAction(action, id, button)
  return busyActions.has(action) ? runBusy(button, run) : run()
}

const handleAction = async (action, id, button) => {
  if (action === 'retry') return startApp()
  if (action === 'eye') return togglePassword(button)
  if (action === 'logout') return logout()

  if (['home', 'new', 'letters', 'archive', 'settings'].includes(action)) {
    navigate(action, { filter: action === 'home' ? 'recent' : getView().filter })
    return
  }

  if (['filter', 'all', 'recent'].includes(action)) {
    getView().filter = id || action
    render()
    const heading = document.querySelector('#orders-panel h2')
    if (heading) {
      heading.tabIndex = -1
      heading.focus()
    }
    return
  }

  if (action === 'order') return navigate('detail', { orderId: id })
  if (action === 'edit-order') return navigate('edit', { orderId: getView().orderId })
  if (action === 'edit-back') return navigate('detail', { orderId: getView().orderId })
  if (action === 'invoice-of') {
    const order = getState().orders.find((item) => item.id === id)
    if (order) await openOrderDocument(order, 2)
    return
  }
  if (action === 'document') {
    const order = orderInView()
    if (order) await openOrderDocument(order, Number(id))
    return
  }

  if (action === 'archived') {
    const letter = getState().letters.find((item) => item.id === id)
    if (letter) showPreview(letter)
    return
  }
  if (action === 'archive-reset') return resetArchive()
  if (action === 'close-preview') return previewDialog().close()
  if (action === 'save-letter') return saveLetterToArchive()
  if (action === 'delete-order') return deleteOrder()
  if (action === 'delete-letter') return deleteArchivedLetter()
  if (action === 'image') return saveLetterImage()
  if (action === 'pdf') return saveLetterPdf()

  if (action === 'advance' || action === 'dp') return advanceOrder(action)

  if (action === 'copy') {
    const order = orderInView()
    if (order) await copyBill(order)
    return
  }

  if (action === 'add-item') return addItemRow()
  if (action === 'remove-item') return removeItemRow(button)
  if (action === 'read-chat') return readCustomerChat(button)
  if (action === 'ai') return writeLetterWithAi(button)

  if (action === 'edit-menu') {
    const menu = getState().menu[Number(id)]
    const form = document.querySelector('#menu-form')
    form.elements.index.value = id
    form.elements.name.value = menu.name
    form.elements.price.value = menu.price
    form.elements.name.focus()
    return
  }

  if (action === 'backup') {
    downloadFile(
      new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' }),
      `cadangan-katering-${localDay()}.json`,
    )
  }
}

const onDocumentInput = (event) => {
  const input = event.target
  input.setCustomValidity?.('')
  if (input.id === 'archive-search') {
    setArchiveFilter('query', input.value)
    refreshArchive()
  }
  if (input.closest('[data-item-row]')) updateOrderTotal()
  else if (input.name === 'dp') updateOrderTotal('percent')
  else if (input.name === 'dpAmount') updateOrderTotal('amount')
}

const archiveFilterKeys = {
  'archive-kind': 'kind',
  'archive-month': 'month',
  'archive-sort': 'sort',
}

const onDocumentChange = (event) => {
  const input = event.target
  if (archiveFilterKeys[input.id]) {
    setArchiveFilter(archiveFilterKeys[input.id], input.value)
    refreshArchive()
  }
  if (input.name === 'item') {
    const menuItem = getState().menu.find((item) => item.name === input.value)
    if (menuItem) {
      input.closest('[data-item-row]').querySelector('[name=price]').value = menuItem.price
      updateOrderTotal()
    }
  }
  if (input.name === 'kind') {
    const form = input.form
    const { subject, body } = form.elements
    const index = Number(input.value)
    const isTemplateSubject = LETTER_KINDS.includes(subject.value) || !subject.value.trim()
    if (isTemplateSubject) subject.value = index === 4 ? '' : LETTER_KINDS[index]
    if (LETTER_TEMPLATES.includes(body.value) || !body.value.trim()) body.value = LETTER_TEMPLATES[index]
  }
}

// Tampilkan pesan bawaan browser untuk kolom wajib yang kosong.
const findInvalidField = (form) => {
  for (const field of form.querySelectorAll('input[required], textarea[required], select[required]')) {
    const empty = field.type === 'checkbox' ? !field.checked : !field.value.trim()
    if (!empty) continue
    if (field.type !== 'checkbox') field.setCustomValidity('Isi kolom ini terlebih dahulu.')
    field.reportValidity()
    return field
  }
  return null
}

const submitOrderForm = async (form, data) => {
  const value = (name) => String(data.get(name) ?? '').trim()
  const editingId = form.dataset.orderId || ''
  if (
    getState().orders.some(
      (order) => order.id !== editingId && order.po.toLowerCase() === value('po').toLowerCase(),
    )
  ) {
    form.elements.po.setCustomValidity('Nomor PO sudah digunakan.')
    form.elements.po.reportValidity()
    return
  }
  const names = data.getAll('item')
  const quantities = data.getAll('qty')
  const prices = data.getAll('price')
  const items = names.map((name, index) => ({
    name: name.trim(),
    qty: Number(quantities[index]),
    price: Number(prices[index]),
  }))
  const total = items.reduce((sum, item) => sum + item.qty * item.price, 0)
  const dpAmount = Number(value('dpAmount'))
  let percent = Number(value('dp'))
  if (form.dataset.dpSource === 'amount' && total > 0 && Number.isFinite(dpAmount)) {
    percent = (dpAmount / total) * 100
  }
  const region = ['village', 'district', 'city', 'postal'].map(value)
  const fields = {
    customer: value('customer'),
    po: value('po'),
    day: value('day'),
    street: value('street'),
    village: value('village'),
    district: value('district'),
    city: value('city'),
    postal: value('postal'),
    address: [value('street'), ...region].filter(Boolean).join(', '),
    dpPercent: Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 20,
    items,
  }

  if (editingId) {
    const existing = getState().orders.find((order) => order.id === editingId)
    if (!existing) {
      notify('Pesanan tidak ditemukan.', true)
      return
    }
    const order = { ...existing, ...fields }
    const saved = await save({
      ...getState(),
      orders: getState().orders.map((item) => (item.id === editingId ? order : item)),
    })
    if (!saved) return
    navigate('detail', { orderId: editingId })
    notify('Pesanan diperbarui.')
    return
  }

  const order = {
    id: uid(),
    ...fields,
    status: 0,
    dpPaid: false,
  }
  const saved = await save({ ...getState(), orders: [order, ...getState().orders] })
  if (!saved) return
  navigate('detail', { orderId: order.id })
  notify('Pesanan baru tersimpan.')
  await openOrderDocument(order, 2)
}

const submitLetterForm = async (data) => {
  const value = (name) => String(data.get(name) ?? '').trim()
  const draft = {
    kind: LETTER_KINDS[Number(value('kind'))],
    recipient: value('recipient'),
    address: value('address'),
    subject: value('subject'),
    body: value('body'),
  }
  // Surat manual di hari yang sama dengan isi sama memakai nomor yang sudah ada.
  const existing = getState().letters.find(
    (letter) =>
      letter.no &&
      !letter.rows &&
      letter.day === localDay() &&
      ['kind', 'recipient', 'subject'].every((field) => letter[field] === draft[field]),
  )
  const numbering = existing ? null : nextLetterNumber(getState(), LETTER_KIND_CODES[Number(value('kind'))])
  const letter = existing
    ? { ...existing, ...draft, sender: { ...getState().business } }
    : { ...makeLetter(getState(), draft), no: numbering.no }
  const letters = existing
    ? getState().letters.map((item) => (item.id === existing.id ? letter : item))
    : [letter, ...getState().letters]

  const saved = await save({ ...getState(), letters, ...(numbering && { seq: numbering.seq }) })
  if (saved) showPreview(letter)
}

const submitBusinessForm = async (data) => {
  const value = (name) => String(data.get(name) ?? '').trim()
  const business = {
    name: value('name'),
    street: value('street'),
    village: value('village'),
    district: value('district'),
    city: value('city'),
    postal: value('postal'),
    address: ['street', 'village', 'district', 'city', 'postal'].map(value).filter(Boolean).join(', '),
    contact: value('contact'),
    signer: value('signer'),
    role: value('role'),
    bank: value('bank'),
  }
  if (await save({ ...getState(), business })) {
    render({ moveFocus: true })
    notify('Data usaha disimpan.')
  }
}

const submitMenuForm = async (data) => {
  const value = (name) => String(data.get(name) ?? '').trim()
  const menu = [...getState().menu]
  const entry = { name: value('name'), price: Number(value('price')) }
  if (value('index') === '') menu.push(entry)
  else menu[Number(value('index'))] = entry
  if (await save({ ...getState(), menu })) {
    render({ moveFocus: true })
    notify('Menu disimpan.')
  }
}

// Tampilkan pemutar kecil di tombol kirim selama proses berjalan.
const withBusy = (form, task) => runBusy(form.querySelector('button[type="submit"]'), task)

const onDocumentSubmit = async (event) => {
  event.preventDefault()
  const form = event.target
  if (form.id === 'login-form') return withBusy(form, () => login(form))
  if (findInvalidField(form)) return

  const data = new FormData(form)
  const task =
    form.id === 'order-form'
      ? () => submitOrderForm(form, data)
      : form.id === 'letter-form'
        ? () => submitLetterForm(data)
        : form.id === 'business-form'
          ? () => submitBusinessForm(data)
          : form.id === 'menu-form'
            ? () => submitMenuForm(data)
            : null
  if (task) return withBusy(form, task)
}

export const bindEvents = () => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('input', onDocumentInput)
  document.addEventListener('change', onDocumentChange)
  document.addEventListener('submit', onDocumentSubmit)
  // Gambar yang gagal dimuat tidak boleh merusak tampilan.
  document.addEventListener(
    'error',
    (event) => {
      if (event.target instanceof HTMLImageElement) event.target.remove()
    },
    true,
  )
}
