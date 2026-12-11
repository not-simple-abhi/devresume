import { DATE } from '../resumeSignals.js'

export const analyzeATSFormat = (resume) => {
  const rawText = resume.rawText || ''
  const sectionsFound = resume.headingsFound || []
  const hasColumnLayout = Boolean(resume.hasColumns) || rawText.split('\n').filter(line => /\S {4,}\S/.test(line)).length > 3
  const dateMatches = [...rawText.matchAll(new RegExp(DATE.source, 'giu'))].length
  const firstBlock = rawText.split('\n').filter(line => line.trim()).slice(0, 10).join('\n')
  const hasContactInHeader = [resume.email, resume.phone].some(value => value && firstBlock.includes(value))
  const needsOCR = Boolean(resume.ocrPages)
  const deductions = []
  const sectionScore = Math.min(sectionsFound.length * 2, 4)

  if (sectionScore < 4) deductions.push({ reason: 'Use clear section headings so your information can be found', points: sectionScore - 4 })
  if (!dateMatches) deductions.push({ reason: 'Use readable dates, such as Jan 2022 – Present', points: -2 })
  if (!hasContactInHeader) deductions.push({ reason: 'Place your contact details near the top of your resume', points: -2 })
  if (needsOCR) deductions.push({ reason: 'Some text required image recognition. Use a searchable copy for automated screening.', points: -2 })
  else if (hasColumnLayout) deductions.push({ reason: 'Check whether the layout reads in the intended order when copied as plain text', points: -2 })

  return {
    maxScore: 10,
    earnedScore: sectionScore + 2 * Number(Boolean(dateMatches)) + 2 * Number(hasContactInHeader) + 2 * Number(!hasColumnLayout && !needsOCR),
    sectionsFound,
    dateMatches,
    hasColumnLayout,
    hasContactInHeader,
    deductions,
  }
}
