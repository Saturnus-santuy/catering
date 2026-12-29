// Menyusun berkas PDF dari halaman kanvas, tanpa pustaka luar.
// Setiap halaman menjadi satu lembar A4 berisi gambar JPEG.

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89

const ascii = (text) => new TextEncoder().encode(text)

// Kanvas diubah menjadi JPEG agar berkas PDF tetap kecil.
const jpegBytes = (canvas, quality = 0.92) =>
  new Promise((resolve, reject) => {
    const url = canvas.toDataURL('image/jpeg', quality)
    if (!url.startsWith('data:image/jpeg')) {
      reject(Error('Gambar gagal dibuat.'))
      return
    }
    const binary = atob(url.split(',')[1])
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index)
    }
    resolve(bytes)
  })

export const canvasesToPdf = async (canvases) => {
  if (!canvases.length) throw Error('Dokumen kosong.')

  const pages = []
  for (const canvas of canvases) {
    pages.push({ canvas, jpeg: await jpegBytes(canvas) })
  }

  const pageId = (index) => 3 + index * 3
  const kids = pages.map((_, index) => `${pageId(index)} 0 R`).join(' ')

  // Isi setiap objek PDF. Gambar ditandai agar ditulis sebagai aliran biner.
  const objects = [
    ascii('<< /Type /Catalog /Pages 2 0 R >>'),
    ascii(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`),
  ]

  pages.forEach((page, index) => {
    const id = pageId(index)
    const stream = `q ${PAGE_WIDTH} 0 0 ${PAGE_HEIGHT} 0 0 cm /Im0 Do Q`
    objects.push(
      ascii(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
          `/Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`,
      ),
      ascii(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`),
      { jpeg: page.jpeg, width: page.canvas.width, height: page.canvas.height },
    )
  })

  const parts = [new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])]
  let size = parts[0].length
  const offsets = []

  objects.forEach((object, index) => {
    offsets.push(size)
    const header = ascii(`${index + 1} 0 obj\n`)
    const footer = ascii('\nendobj\n')
    let body
    if (object.jpeg) {
      const head = ascii(
        `<< /Type /XObject /Subtype /Image /Width ${object.width} /Height ${object.height} ` +
          `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${object.jpeg.length} >>\nstream\n`,
      )
      body = [head, object.jpeg, ascii('\nendstream')]
    } else {
      body = [object]
    }
    parts.push(header, ...body, footer)
    size += header.length + footer.length + body.reduce((total, part) => total + part.length, 0)
  })

  const startXref = size
  const entries = offsets
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('')
  const xref = ascii(
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${entries}` +
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`,
  )
  parts.push(xref)

  return new Blob(parts, { type: 'application/pdf' })
}
