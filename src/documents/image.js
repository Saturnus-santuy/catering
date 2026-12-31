// Menggambar surat ke halaman A4 bergaya dokumen Word, lalu mengunduh PNG atau PDF.
import { brand } from '../data/config.js'
import { downloadFile, slugify } from '../lib/format.js'
import {
  letterPlaceAndDate,
  letterSigners,
  letterTableRows,
  recipientAddressLines,
  recipientLabel,
  senderAddressLine,
} from './letter.js'
import { canvasesToPdf } from './pdf.js'

const INK = '#111111'
const ACCENT = '#a30f1f'
const MUTED = '#5a5a5a'
const PAPER = '#ffffff'
const TABLE_HEAD = '#f1f1f1'

// Ukuran halaman A4 pada skala gambar, 1000 : 1414.
const PAGE_WIDTH = 1000
const PAGE_HEIGHT = 1414
const SCALE = 2
const MARGIN = 110
const CONTENT = PAGE_WIDTH - MARGIN * 2
const CELL_PAD = 12
const LINE_HEIGHT = 1.35
const BODY = 20
const FONT = '"Times New Roman", Times, serif'

const loadLogo = async () => {
  const logo = new Image()
  logo.src = brand.logo
  await logo.decode().catch(() => {})
  return logo
}

// Lebar kolom tabel mengikuti lebar isi halaman.
const tableWidths = (count) => {
  const weights = count === 5 ? [0.07, 0.39, 0.14, 0.17, 0.23] : [0.08, 0.66, 0.26]
  const widths = weights.map((weight) => Math.round(CONTENT * weight))
  widths[widths.length - 1] += CONTENT - widths.reduce((total, width) => total + width, 0)
  return widths
}

const renderLetter = (letter, logo) => {
  const pages = []
  let context = null
  let y = MARGIN

  const startPage = () => {
    const canvas = document.createElement('canvas')
    canvas.width = PAGE_WIDTH * SCALE
    canvas.height = PAGE_HEIGHT * SCALE
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Kanvas tidak tersedia.')
    ctx.scale(SCALE, SCALE)
    ctx.lineWidth = 1.6
    ctx.fillStyle = PAPER
    ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT)
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    pages.push(canvas)
    context = ctx
    y = MARGIN
  }

  const floor = PAGE_HEIGHT - MARGIN
  const room = (height) => y + height <= floor

  const setFont = (size, bold) => {
    context.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`
    context.fillStyle = INK
  }

  // Pecah teks per baris dan per kata agar tidak melewati lebar kolom.
  const wrap = (value, width) =>
    String(value ?? '')
      .replace(/\t/g, '  ')
      .split('\n')
      .flatMap((line) => {
        const lines = ['']
        for (const word of line.split(' ')) {
          const last = lines.at(-1)
          const candidate = last ? `${last} ${word}` : word
          if (context.measureText(candidate).width <= width) {
            lines[lines.length - 1] = candidate
            continue
          }
          if (last) lines.push('')
          for (const char of word) {
            if (context.measureText(lines.at(-1) + char).width > width) lines.push('')
            lines[lines.length - 1] += char
          }
        }
        return lines
      })

  // Tulis paragraf baris demi baris, pindah halaman bila ruang habis.
  const text = (value, { size = BODY, bold = false, x = MARGIN, width = CONTENT } = {}) => {
    const step = Math.round(size * LINE_HEIGHT)
    setFont(size, bold)
    for (const line of wrap(value, width)) {
      if (!room(step)) startPage()
      setFont(size, bold)
      context.fillText(line, x, y)
      y += step
    }
    return y
  }

  const rule = (thickness = 3, color = ACCENT) => {
    if (!room(thickness)) startPage()
    context.fillStyle = color
    context.fillRect(MARGIN, y, CONTENT, thickness)
    y += thickness
  }

  startPage()

  // Kop surat: logo di kiri, nama usaha, alamat satu baris, lalu kontak.
  const logoHeight = 72
  const logoWidth = logo.naturalWidth
    ? Math.min(120, (logoHeight * logo.naturalWidth) / logo.naturalHeight)
    : 0
  const headerTop = y
  if (logoWidth) context.drawImage(logo, MARGIN, headerTop, logoWidth, logoHeight)
  const headerX = MARGIN + (logoWidth ? logoWidth + 26 : 0)
  const headerWidth = CONTENT - (headerX - MARGIN)
  text(letter.sender.name, { size: 32, bold: true, x: headerX, width: headerWidth })
  y += 4
  text(senderAddressLine(letter), { size: 18, x: headerX, width: headerWidth })
  y += 14
  text(letter.sender.contact, { size: 18, x: headerX, width: headerWidth })
  y = Math.max(y, headerTop + logoHeight) + 24

  rule(3)
  y += 26

  // Tempat dan tanggal, rata kanan seperti surat resmi.
  setFont(BODY, false)
  context.textAlign = 'right'
  context.fillText(letterPlaceAndDate(letter), PAGE_WIDTH - MARGIN, y)
  context.textAlign = 'left'
  y += 46

  text(letter.subject, { size: 27, bold: true })
  if (letter.no) text(`Nomor: ${letter.no}`, { size: 19 })
  y += 22

  text(`${recipientLabel(letter)} ${letter.recipient}`)
  if (letter.address) text(recipientAddressLines(letter))
  y += 22

  if (letter.body) {
    text(letter.body)
    y += 20
  }

  if (letter.rows?.length) {
    const rows = letterTableRows(letter)
    const columns = tableWidths(rows[0].length)
    const cellStep = 24

    const measure = (row, isHead) => {
      setFont(18, isHead)
      return row.map((cell, column) => wrap(cell, columns[column] - CELL_PAD * 2))
    }

    const paintRow = (row, isHead) => {
      const lines = measure(row, isHead)
      const height = Math.max(...lines.map((cell) => cell.length)) * cellStep + 16
      if (isHead) {
        context.fillStyle = TABLE_HEAD
        context.fillRect(MARGIN, y, CONTENT, height)
      }
      let x = MARGIN
      context.strokeStyle = INK
      lines.forEach((cellLines, column) => {
        context.strokeRect(x, y, columns[column], height)
        const right = column >= 2
        setFont(18, isHead)
        context.textAlign = right ? 'right' : column === 0 ? 'center' : 'left'
        const textX = right
          ? x + columns[column] - CELL_PAD
          : column === 0
            ? x + columns[column] / 2
            : x + CELL_PAD
        cellLines.forEach((line, index) => context.fillText(line, textX, y + 8 + index * cellStep))
        x += columns[column]
      })
      context.textAlign = 'left'
      y += height
    }

    const [header, ...body] = rows
    const rowHeight = (row, isHead) =>
      Math.max(...measure(row, isHead).map((cell) => cell.length)) * cellStep + 16

    paintRow(header, true)
    body.forEach((row) => {
      const height = rowHeight(row, false)
      if (!room(height)) {
        startPage()
        // Halaman lanjutan mengulang baris judul tabel.
        paintRow(header, true)
      }
      paintRow(row, false)
    })

    if (letter.summary?.length) {
      const boxWidth = 420
      const boxX = PAGE_WIDTH - MARGIN - boxWidth
      const rowHeightSummary = 40
      y += 22
      letter.summary.forEach(([label, value], index) => {
        const last = index === letter.summary.length - 1
        if (!room(rowHeightSummary)) startPage()
        if (last) {
          context.fillStyle = TABLE_HEAD
          context.fillRect(boxX, y, boxWidth, rowHeightSummary)
        }
        context.strokeStyle = INK
        context.strokeRect(boxX, y, boxWidth, rowHeightSummary)
        setFont(19, last)
        context.textAlign = 'left'
        context.fillText(label, boxX + CELL_PAD, y + 11)
        context.textAlign = 'right'
        context.fillText(value, boxX + boxWidth - CELL_PAD, y + 11)
        context.textAlign = 'left'
        y += rowHeightSummary
      })
    }
    y += 24
  }

  if (letter.note) {
    text(letter.note, { size: 19 })
    y += 14
  }

  // Tanda tangan: penerima di kiri bila ada, pengirim di kanan.
  const signers = letterSigners(letter)
  const signWidth = 280
  y += 40
  if (!room(230)) startPage()
  const signatureTop = y
  let lowest = y
  signers.forEach(([title, name, role], index) => {
    const x = signers.length > 1 && index === 0 ? MARGIN : PAGE_WIDTH - MARGIN - signWidth
    y = signatureTop
    text(title, { x, width: signWidth })
    y += 86
    text(name, { x, width: signWidth, bold: true })
    text(role, { x, width: signWidth, size: 17 })
    lowest = Math.max(lowest, y)
  })

  // Kaki halaman: nomor dokumen dan nomor halaman.
  pages.forEach((canvas, index) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.save()
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0)
    ctx.fillStyle = MUTED
    ctx.textBaseline = 'alphabetic'
    ctx.font = `15px ${FONT}`
    if (letter.no) {
      ctx.textAlign = 'left'
      ctx.fillText(`${letter.kind} · ${letter.no}`, MARGIN, PAGE_HEIGHT - 52)
    }
    ctx.textAlign = 'right'
    ctx.fillText(`Halaman ${index + 1} dari ${pages.length}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 52)
    ctx.restore()
  })

  return pages
}

const fileName = (letter) => slugify(`${letter.subject} ${letter.no || ''}`, 'surat')

const savePng = async (canvas, name) => {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('Gambar gagal dibuat.')
  downloadFile(blob, name)
}

// Beberapa halaman ditempel berurutan, dengan garis pemisah tipis.
const stackPages = (pages) => {
  const gap = 28
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_WIDTH * SCALE
  canvas.height = pages.length * PAGE_HEIGHT * SCALE + gap * (pages.length - 1)
  const context = canvas.getContext('2d')
  if (!context) throw Error('Kanvas tidak tersedia.')
  context.fillStyle = '#e6e6e6'
  context.fillRect(0, 0, canvas.width, canvas.height)
  pages.forEach((page, index) => {
    context.drawImage(page, 0, index * (PAGE_HEIGHT * SCALE + gap))
  })
  return canvas
}

export const downloadLetterImage = async (letter) => {
  const logo = await loadLogo()
  const pages = renderLetter(letter, logo)
  const canvas = pages.length === 1 ? pages[0] : stackPages(pages)
  await savePng(canvas, `${fileName(letter)}.png`)
}

export const downloadLetterPdf = async (letter) => {
  const logo = await loadLogo()
  const pages = renderLetter(letter, logo)
  downloadFile(await canvasesToPdf(pages), `${fileName(letter)}.pdf`)
}
