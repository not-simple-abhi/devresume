import fs from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, sep } from 'node:path'
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { hasReadableText } from '../parsers/resumeFormats.js'

const require = createRequire(import.meta.url)
const standardFontDataUrl = join(dirname(require.resolve('pdfjs-dist/package.json')), 'standard_fonts') + sep

const MAX_PAGES = 30
const MAX_TEXT_LENGTH = 60000
const MAX_OCR_PAGES = 6

function joinFragments(fragments) {
  return fragments.map((fragment, index) => {
    const previous = fragments[index - 1]
    const gap = previous ? fragment.x - previous.end : 0
    const space = gap >= 18 ? '    ' : gap >= 1.5 ? ' ' : ''
    return space + fragment.text
  }).join('').trim()
}

function findGutter(rows) {
  const alignments = new Map()
  for (const row of rows) {
    for (let index = 1; index < row.length; index++) {
      const fragment = row[index]
      if (fragment.x - row[index - 1].end < 24) continue
      const rightText = joinFragments(row.slice(index))
      if (!/^\p{L}/u.test(rightText) || rightText.length < 12) continue
      const columnStart = Math.round(fragment.x / 10) * 10
      alignments.set(columnStart, (alignments.get(columnStart) || 0) + 1)
    }
  }
  return [...alignments.entries()].sort((a, b) => b[1] - a[1]).find(([, rows]) => rows >= 3)?.[0]
}

function readColumns(rows, columnStart) {
  const output = []
  let left = []
  let right = []
  const flush = () => {
    output.push(...left, '', ...right)
    left = []
    right = []
  }

  for (const row of rows) {
    const crossing = row.some(fragment => fragment.x < columnStart - 10 && fragment.end > columnStart - 8)
    if (crossing) {
      flush()
      output.push(joinFragments(row))
      continue
    }
    const leftText = joinFragments(row.filter(fragment => fragment.x < columnStart - 8))
    const rightText = joinFragments(row.filter(fragment => fragment.x >= columnStart - 8))
    if (leftText) left.push(leftText)
    if (rightText) right.push(rightText)
  }
  flush()
  return output.join('\n')
}

function readPage(items) {
  const rows = new Map()
  for (const item of items) {
    if (!item.str?.trim()) continue
    const [,,,, x, y] = item.transform
    const band = Math.floor(y / 2.5)
    const neighbors = [rows.get(band), rows.get(band - 1), rows.get(band + 1)]
    let row = neighbors.find(row => row && Math.abs(row.y - y) <= 2.5)
    if (!row) {
      row = { y, fragments: [] }
      rows.set(band, row)
    }
    row.fragments.push({ x, end: x + item.width, text: item.str })
  }

  const orderedRows = [...rows.values()].sort((a, b) => b.y - a.y)
    .map(({ fragments }) => fragments.sort((a, b) => a.x - b.x))
  const columnStart = findGutter(orderedRows)
  return {
    text: columnStart === undefined ? orderedRows.map(joinFragments).join('\n') : readColumns(orderedRows, columnStart),
    hasColumns: columnStart !== undefined,
  }
}

async function needsOCR(page, text) {
  if (text.length >= 180) return false
  const { fnArray, argsArray } = await page.getOperatorList()
  if (!hasReadableText(text)) return fnArray.length > 0
  return fnArray.some((op, index) => {
    if (op === OPS.paintImageXObject) {
      const [, width, height] = argsArray[index]
      return width * height >= 200000
    }
    if (op === OPS.paintInlineImageXObject) {
      const [{ width, height }] = argsArray[index]
      return width * height >= 200000
    }
    return false
  })
}

async function renderPage(pdf, page) {
  const original = page.getViewport({ scale: 1 })
  const viewport = page.getViewport({ scale: Math.min(3, 2100 / Math.max(original.width, original.height)) })
  const target = pdf.canvasFactory.create(Math.ceil(viewport.width), Math.ceil(viewport.height))
  try {
    await page.render({ canvasContext: target.context, viewport }).promise
    return target.canvas.toBuffer('image/jpeg', 88)
  } finally {
    pdf.canvasFactory.destroy(target)
  }
}

const invalidPdf = (message) => Object.assign(new Error(message), { statusCode: 422 })

export const parsePDF = async (filePath, { transcribe } = {}) => {
  const data = new Uint8Array(await fs.readFile(filePath))
  const task = getDocument({ data, standardFontDataUrl, isEvalSupported: false })
  try {
    const pdf = await task.promise
    if (pdf.numPages > MAX_PAGES) throw invalidPdf('Upload a PDF with 30 pages or fewer.')

    const pages = []
    const scans = []
    let textLength = 0
    let hasColumns = false
    for (let index = 1; index <= pdf.numPages; index++) {
      const page = await pdf.getPage(index)
      try {
        const content = await page.getTextContent()
        const parsed = readPage(content.items)
        hasColumns ||= parsed.hasColumns
        pages.push(parsed.text)
        textLength += parsed.text.length
        if (textLength > MAX_TEXT_LENGTH) throw invalidPdf('The resume contains too much text. Upload a shorter version.')
        if (transcribe && await needsOCR(page, parsed.text)) {
          scans.push(index)
          if (scans.length > MAX_OCR_PAGES) throw invalidPdf('Upload a PDF with six or fewer scanned pages, or use a searchable copy.')
        }
      } finally {
        page.cleanup()
      }
    }

    let unreadablePages = 0
    const signal = AbortSignal.timeout(35000)
    for (let start = 0; start < scans.length; start += 3) {
      const batch = scans.slice(start, start + 3)
      const images = []
      for (const index of batch) {
        const page = await pdf.getPage(index)
        try {
          images.push(await renderPage(pdf, page))
        } finally {
          page.cleanup()
        }
      }
      const transcriptions = await Promise.all(images.map(image => transcribe(image, 'image/jpeg', signal)))
      for (const [position, index] of batch.entries()) {
        const recovered = transcriptions[position]?.trim()
        if (hasReadableText(recovered)) {
          const nativeText = pages[index - 1].trim()
          const collapse = value => value.replace(/\s+/g, ' ').toLowerCase()
          pages[index - 1] = nativeText && !collapse(recovered).includes(collapse(nativeText))
            ? nativeText + '\n' + recovered : recovered
        } else {
          unreadablePages++
        }
      }
    }
    return { text: pages.join('\n\n'), hasColumns, pages: pdf.numPages, ocrPages: scans.length, unreadablePages }
  } finally {
    await task.destroy().catch(() => {})
  }
}
