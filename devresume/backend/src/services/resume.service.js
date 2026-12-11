import fs from 'node:fs/promises'
import path from 'node:path'
import { parsePDF } from '../utils/pdfParser.js'
import { parseDOCX } from '../utils/docxParser.js'
import { parseResume } from '../parsers/resumeParser.js'
import { enrichResumeStructure } from '../parsers/aiResumeParser.js'
import { hasResumeAI, transcribeResumeImage } from '../config/aiClient.js'
import { allowedResumeFormats, hasReadableText, imageMimeTypes, isSupportedImage, textExtensions } from '../parsers/resumeFormats.js'

const uploadError = (message, statusCode = 422) => Object.assign(new Error(message), { statusCode })

function decodeResumeText(bytes) {
  const encoding = bytes[0] === 255 && bytes[1] === 254 ? 'utf-16le'
    : bytes[0] === 254 && bytes[1] === 255 ? 'utf-16be' : 'utf-8'
  const text = new TextDecoder(encoding, { fatal: true }).decode(bytes)
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/u.test(text)) throw new Error('Invalid text file')
  return text
}

async function transcribe(bytes, mimeType, signal) {
  if (!hasResumeAI()) {
    throw uploadError('Image and scanned PDF review requires a configured AI provider. Upload a searchable PDF, DOCX, or text file.', 503)
  }
  try {
    const uri = `data:${mimeType};base64,${bytes.toString('base64')}`
    return await transcribeResumeImage(uri, signal)
  } catch {
    throw uploadError('Image transcription is temporarily unavailable. Try again or upload a searchable copy.', 503)
  }
}

export const processUploadedResume = async (file) => {
  const ext = path.extname(file.originalname).toLowerCase()
  let extracted

  try {
    if (ext === '.pdf') extracted = await parsePDF(file.path, { transcribe })
    else if (ext === '.docx') extracted = await parseDOCX(file.path)
    else if (textExtensions.includes(ext)) extracted = { text: decodeResumeText(await fs.readFile(file.path)) }
    else if (Object.hasOwn(imageMimeTypes, ext)) {
      const mimeType = imageMimeTypes[ext]
      const bytes = await fs.readFile(file.path)
      if (!isSupportedImage(bytes, mimeType)) throw uploadError('The image does not match its file extension. Export it as JPG or PNG and try again.')
      extracted = { text: await transcribe(bytes, mimeType), ocrPages: 1 }
    } else {
      throw uploadError(`Unsupported file format "${ext}". Choose ${allowedResumeFormats}.`, 400)
    }
  } catch (error) {
    if (error.statusCode) throw error
    throw uploadError('Could not read this file. Check that it opens and is unlocked, or export a new copy.')
  } finally {
    await fs.unlink(file.path).catch(error => {
      console.warn('[ResumeService] Could not delete temp file:', error.code)
    })
  }

  const { text, hasColumns = false, ocrPages = 0, unreadablePages = 0 } = extracted
  if (!hasReadableText(text)) throw uploadError('Could not extract readable resume text. Try a sharper image or a searchable copy.')
  if (text.length > 60000) throw uploadError('The resume contains too much text. Upload a shorter version.')

  return enrichResumeStructure({ ...parseResume(text), hasColumns, ocrPages, unreadablePages })
}
