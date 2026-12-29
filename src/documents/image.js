// Menggambar surat ke kanvas, lalu mengunduhnya sebagai PNG.
import { brand } from '../data/config.js'
import { downloadFile, slugify } from '../lib/format.js'
import {
  letterPlaceAndDate,
  letterSigners,
  letterTableRows,
  recipientLabel,
} from './letter.js'

const INK = '#111111'
const ACCENT = '#a30f1f'
const TABLE_HEAD = '#ffd43b'
const PAPER = '#ffffff'
const PAGE_WIDTH = 1000
const MARGIN = 70
const CONTENT = PAGE_WIDTH - MARGIN * 2
const CELL_PAD = 12
const LINE_HEIGHT = 1.5
const WORK_HEIGHT = 6000

const loadLogo = async () => {
  const logo = new Image()
  logo.src = brand.logo
  await logo.decode().catch(() => {})
  return logo
}

export const downloadLetterImage = async (letter) => {
  const logo = await loadLogo()
  const work = document.createElement('canvas')
  work.width = PAGE_WIDTH
  work.height = WORK_HEIGHT
  const context = work.getContext('2d')
  if (!context) throw Error('Kanvas tidak tersedia.')

  context.textBaseline = 'top'
  context.textAlign = 'left'
  context.lineWidth = 2

  const setFont = (size, bold) => {
    context.font = `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`
    context.fillStyle = INK
  }

  // Pecah teks per baris dan per kata agar tidak melewati lebar kolom.
  const wrap = (text, width) =>
    String(text)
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

  const paint = () => {
    let y = MARGIN

    // Tulis teks berbaris. Mengembalikan posisi bawah teks.
    const text = (value, size = 20, bold = false, x = MARGIN, width = CONTENT) => {
      setFont(size, bold)
      let top = y
      for (const line of wrap(value, width)) {
        context.fillText(line, x, top)
        top += Math.round(size * LINE_HEIGHT)
      }
      y = top
      return y
    }

    const rule = (thickness = 4, color = ACCENT) => {
      context.fillStyle = color
      context.fillRect(MARGIN, y, CONTENT, thickness)
      y += thickness
    }

    // Kop surat: logo di kiri, nama usaha di kanan.
    const logoHeight = 86
    const logoWidth = logo.naturalWidth
      ? Math.min(150, (logoHeight * logo.naturalWidth) / logo.naturalHeight)
      : 0
    if (logoWidth) context.drawImage(logo, MARGIN, y, logoWidth, logoHeight)
    const headerX = MARGIN + (logoWidth ? logoWidth + 24 : 0)
    const headerWidth = CONTENT - (headerX - MARGIN)
    const headerTop = y
    y = headerTop
    text(letter.sender.name, 32, true, headerX, headerWidth)
    y += 6
    text(`${letter.sender.address}\n${letter.sender.contact}`, 18, false, headerX, headerWidth)
    y = Math.max(y, headerTop + logoHeight) + 26

    rule(4)
    y += 24

    // Tanggal rata kanan.
    setFont(20, false)
    context.textAlign = 'right'
    context.fillText(letterPlaceAndDate(letter), PAGE_WIDTH - MARGIN, y)
    context.textAlign = 'left'
    y += 44

    text(letter.subject, 28, true)
    if (letter.no) text(`Nomor: ${letter.no}`, 20)
    y += 22

    text(`${recipientLabel(letter)} ${letter.recipient}`, 20)
    if (letter.address) text(letter.address, 20)
    y += 22

    if (letter.body) {
      text(letter.body, 20)
      y += 22
    }

    if (letter.rows?.length) {
      const rows = letterTableRows(letter)
      const [header, ...body] = rows
      const columns =
        header.length === 5 ? [60, 350, 130, 150, 170] : [70, 600, 190]
      const alignRight = (column) => column >= 2

      body.unshift(header)
      body.forEach((row, rowIndex) => {
        const isHead = rowIndex === 0
        setFont(19, isHead)
        const lines = row.map((cell, column) => wrap(cell, columns[column] - CELL_PAD * 2))
        const rowHeight = Math.max(...lines.map((cellLines) => cellLines.length)) * 27 + 18
        if (isHead) {
          context.fillStyle = TABLE_HEAD
          context.fillRect(MARGIN, y, CONTENT, rowHeight)
        }
        let x = MARGIN
        context.strokeStyle = INK
        lines.forEach((cellLines, column) => {
          context.strokeRect(x, y, columns[column], rowHeight)
          const right = alignRight(column)
          context.textAlign = right ? 'right' : 'left'
          setFont(19, isHead)
          const textX = right ? x + columns[column] - CELL_PAD : x + CELL_PAD
          cellLines.forEach((line, index) =>
            context.fillText(line, textX, y + 11 + index * 27),
          )
          x += columns[column]
        })
        context.textAlign = 'left'
        y += rowHeight
      })

      if (letter.summary?.length) {
        const boxWidth = 430
        const boxX = PAGE_WIDTH - MARGIN - boxWidth
        const rowHeight = 42
        y += 22
        letter.summary.forEach(([label, value], index) => {
          const last = index === letter.summary.length - 1
          if (last) {
            context.fillStyle = TABLE_HEAD
            context.fillRect(boxX, y, boxWidth, rowHeight)
          }
          context.strokeStyle = INK
          context.strokeRect(boxX, y, boxWidth, rowHeight)
          context.textAlign = 'left'
          setFont(20, last)
          context.fillText(label, boxX + CELL_PAD, y + 12)
          context.textAlign = 'right'
          context.fillText(value, boxX + boxWidth - CELL_PAD, y + 12)
          context.textAlign = 'left'
          y += rowHeight
        })
      }
      y += 22
    }

    if (letter.note) {
      text(letter.note, 19)
      y += 16
    }

    // Tanda tangan: penerima di kiri bila ada, pengirim di kanan.
    const signers = letterSigners(letter)
    y += 46
    const signatureTop = y
    const signatureWidth = 300
    let bottom = y
    signers.forEach(([title, name, role], index) => {
      const x = signers.length > 1 && index === 0 ? MARGIN : PAGE_WIDTH - MARGIN - signatureWidth
      y = signatureTop
      text(title, 20, false, x, signatureWidth)
      y += 92
      text(name, 20, true, x, signatureWidth)
      text(role, 18, false, x, signatureWidth)
      bottom = Math.max(bottom, y)
    })

    return Math.max(bottom, signatureTop) + MARGIN
  }

  const height = paint()
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_WIDTH
  canvas.height = Math.max(MARGIN * 2 + 200, Math.ceil(height))
  const output = canvas.getContext('2d')
  if (!output) throw Error('Kanvas tidak tersedia.')
  output.fillStyle = PAPER
  output.fillRect(0, 0, canvas.width, canvas.height)
  output.drawImage(work, 0, 0)

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('Gambar gagal dibuat.')
  downloadFile(blob, `${slugify(`${letter.subject} ${letter.no || ''}`, 'surat')}.png`)
}
