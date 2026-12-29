// Menggambar surat ke kanvas, lalu mengunduhnya sebagai PNG.
import { brand } from '../data/config.js'
import { downloadFile, slugify } from '../lib/format.js'
import {
  letterPlaceAndDate,
  letterSigners,
  letterTableRows,
  recipientLabel,
} from './letter.js'

const INK = '#30221c'
const ACCENT = '#9e202b'
const TABLE_LINE = '#8a7a6a'
const TABLE_HEAD = '#f3e3c3'
const PAPER = '#fffcf6'
const PAGE_WIDTH = 1000

const loadLogo = async () => {
  const logo = new Image()
  logo.src = brand.logo
  await logo.decode().catch(() => {})
  return logo
}

export const downloadLetterImage = async (letter) => {
  const logo = await loadLogo()
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_WIDTH
  let context = canvas.getContext('2d')
  if (!context) throw Error('Kanvas tidak tersedia.')

  context.textBaseline = 'top'
  context.textAlign = 'left'

  const setFont = (size, bold) => {
    context.font = `${bold ? 'bold ' : ''}${size}px Arial`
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
    let y = 50
    const write = (text, size = 22, bold = false, x = 70, width = 860) => {
      setFont(size, bold)
      for (const line of wrap(text, width)) {
        context.fillText(line, x, y)
        y += size + 10
      }
    }

    const logoWidth = logo.naturalWidth ? Math.min(140, (110 * logo.naturalWidth) / logo.naturalHeight) : 0
    if (logoWidth) {
      context.drawImage(logo, 70, y, logoWidth, (logoWidth * logo.naturalHeight) / logo.naturalWidth)
    }
    write(letter.sender.name, 34, true, 230, 700)
    write(`${letter.sender.address}\n${letter.sender.contact}`, 19, false, 230, 700)
    y = Math.max(y, 170)

    context.fillStyle = ACCENT
    context.fillRect(70, y, 860, 4)
    y += 28

    context.textAlign = 'right'
    write(letterPlaceAndDate(letter), 21, false, 930)
    context.textAlign = 'left'

    write(letter.subject, 28, true)
    if (letter.no) write(`Nomor: ${letter.no}`, 21)
    y += 14
    write(`${recipientLabel(letter)} ${letter.recipient}\n${letter.address}`)
    y += 14
    write(letter.body)
    y += 14

    if (letter.rows) {
      const rows = letterTableRows(letter)
      const columns = rows[0].length === 5 ? [60, 360, 130, 150, 160] : [70, 600, 190]
      for (const [rowIndex, row] of rows.entries()) {
        setFont(19, rowIndex === 0)
        const lines = row.map((cell, column) => wrap(cell, columns[column] - 16))
        const height = Math.max(...lines.map((cellLines) => cellLines.length)) * 26 + 14
        if (rowIndex === 0) {
          context.fillStyle = TABLE_HEAD
          context.fillRect(70, y, 860, height)
          setFont(19, true)
        }
        let x = 70
        context.strokeStyle = TABLE_LINE
        lines.forEach((cellLines, column) => {
          context.strokeRect(x, y, columns[column], height)
          cellLines.forEach((text, line) => context.fillText(text, x + 8, y + 9 + line * 26))
          x += columns[column]
        })
        y += height
      }
      y += 14
      for (const [label, value] of letter.summary) {
        setFont(21, true)
        context.fillText(label, 540, y)
        context.textAlign = 'right'
        context.fillText(value, 930, y)
        context.textAlign = 'left'
        y += 32
      }
    }

    if (letter.note) {
      y += 14
      write(letter.note)
    }
    y += 40

    const signatureTop = y
    let bottom = y
    letterSigners(letter)
      .reverse()
      .forEach(([title, name, role], index) => {
        y = signatureTop
        const x = index ? 70 : 620
        write(title, 22, false, x, 310)
        y += 90
        write(name, 22, true, x, 310)
        write(role, 19, false, x, 310)
        bottom = Math.max(bottom, y)
      })
    return bottom + 60
  }

  canvas.height = Math.max(1000, paint())
  context.fillStyle = PAPER
  context.fillRect(0, 0, canvas.width, canvas.height)
  paint()

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('Gambar gagal dibuat.')
  downloadFile(blob, `${slugify(`${letter.subject} ${letter.no || ''}`, 'surat')}.png`)
}
