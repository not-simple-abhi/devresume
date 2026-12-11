export const imageMimeTypes = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
}

export const textExtensions = ['.txt', '.md']
export const resumeExtensions = ['.pdf', '.docx', ...textExtensions, ...Object.keys(imageMimeTypes)]
export const allowedResumeFormats = 'PDF, DOCX, TXT, Markdown, JPG, or PNG'
export const hasReadableText = (text) => (text?.match(/\p{L}/gu) || []).length >= 25

export function isSupportedImage(bytes, mimeType) {
  if (mimeType === 'image/jpeg') return bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
}
