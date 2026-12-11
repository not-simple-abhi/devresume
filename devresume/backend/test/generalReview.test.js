import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseResume } from '../src/parsers/resumeParser.js'
import { analyzeResume } from '../src/intelligence/resumeAnalyzer.js'
import { calculateScore } from '../src/ruleEngine/calculateScore.js'
import { buildJDContext } from '../src/rag/jdRag.js'
import { processUploadedResume } from '../src/services/resume.service.js'

const nursingResume = `Élodie Martin
(415) 555-0189 | elodie@example.com
Professional Profile: Registered nurse with acute care experience.
Core Competencies: Patient triage; Wound care; Patient education
Clinical Experience
Registered Nurse | City Hospital
03/2021 – Present
• Treated 30 patients weekly and educated their families.
Experience mentoring new nurses improved handover quality.
Education & Training
Bachelor of Nursing
City University
2020
Licenses & Certifications: Registered Nurse (RN)
`

test('scores a non-technical resume with varied headings and inline sections', () => {
  const resume = parseResume(nursingResume)
  assert.equal(resume.name, 'Élodie Martin')
  assert.equal(resume.phone, '(415) 555-0189')
  assert.deepEqual(resume.skills, ['Patient triage', 'Wound care', 'Patient education'])
  assert.match(resume.experience[0], /Experience mentoring/)
  assert.equal(resume.experience.length, 1)
  assert.match(resume.education[0], /Bachelor of Nursing\nCity University\n2020/)
  assert.deepEqual(resume.achievements, ['Registered Nurse (RN)'])
  const analysis = analyzeResume(resume, { includeCatalog: false })
  const result = calculateScore(analysis)
  assert.equal(analysis.keywords, null)
  assert.equal(result.maxBreakdown.projects, 0)
  assert.equal(result.atsScore, 100)
  assert.equal(result.overall, 100)
  assert.deepEqual(result.topDeductions, [])
})

test('retains an unheaded work block and leaves optional sections out of scoring', () => {
  const resume = parseResume(`Sam Patel
sam@example.com
Program Coordinator
January 2019 to April 2024
Coordinated events for 300 participants.
Core competencies: Event logistics, Budget tracking, Volunteer onboarding`)
  assert.match(resume.experience[0], /^Program Coordinator\nJanuary/)
  assert.equal(resume.headingsFound.includes('experience'), false)
  const result = calculateScore(analyzeResume(resume, { includeCatalog: false }))
  assert.equal(result.maxBreakdown.education, 0)
  assert.equal(result.maxBreakdown.projects, 0)
  assert.equal(result.maxBreakdown.experience, 55)
})

test('job match grounds requirements in the posting and matches whole phrases', async () => {
  const posting = 'Required skills include patient triage, wound care, and care planning. Preferred skills include C++.'
  const result = await buildJDContext(posting, parseResume(nursingResume), async () => ({
    requirements: [
      { term: 'patient triage', required: true },
      { term: 'Wound care', required: true },
      { term: 'wound care', required: true },
      { term: 'care planning', required: true },
      { term: 'C++', required: false },
      { term: 'Docker', required: true },
    ],
  }))
  assert.equal(result.jdMatchScore, 50)
  assert.deepEqual(result.matchedKeywords, ['patient triage', 'wound care'])
  assert.deepEqual(result.missingKeywords, ['care planning', 'C++'])
  assert.deepEqual(result.topPriority, ['care planning'])
})

test('job match works with an explicit skills list when the model is unavailable', async () => {
  const unavailable = async () => { throw new Error('offline') }
  const resume = parseResume(nursingResume)
  const result = await buildJDContext('We are hiring a nurse.\nRequired skills: Wound care; Care planning.', resume, unavailable)
  assert.equal(result.jdMatchScore, 50)
  assert.equal(result.method, 'labeled-skills')
  const noMatch = await buildJDContext('We are hiring a nurse to coordinate inpatient care at a regional clinic.', resume, unavailable)
  assert.equal(noMatch.jdMatchScore, null)
  assert.equal(noMatch.method, 'unavailable')
})

test('uploads a PDF with aligned columns and keeps experience separate from skills', async () => {
  const lines = [
    [45, 740, 'Elodie Martin'], [45, 720, 'elodie@example.com'],
    [45, 680, 'Core Competencies'], [290, 680, 'Clinical Experience'],
    [45, 660, 'Patient triage'], [290, 660, 'Registered Nurse | City Hospital'],
    [45, 640, 'Wound care'], [290, 640, '03/2021 - Present'],
    [45, 620, 'Patient communication'], [290, 620, 'Treated 30 patients weekly.'],
  ]
  const stream = lines.map(([x, y, text]) => `BT /F1 11 Tf ${x} ${y} Td (${text}) Tj ET`).join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = pdf.length
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
    return String(offset).padStart(10, '0') + ' 00000 n \n'
  })
  const xref = pdf.length
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`

  const dir = await mkdtemp(join(tmpdir(), 'devresume-test-'))
  const path = join(dir, 'resume.pdf')
  await writeFile(path, pdf)
  try {
    const resume = await processUploadedResume({ originalname: 'resume.pdf', path })
    assert.equal(resume.hasColumns, true)
    assert.deepEqual(resume.skills, ['Patient triage', 'Wound care', 'Patient communication'])
    assert.match(resume.experience[0], /Registered Nurse.*\n03\/2021 - Present\nTreated/)
  } finally {
    await rmdir(dir)
  }
})
