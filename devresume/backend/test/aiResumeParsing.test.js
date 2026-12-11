import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, readdir, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { enrichResumeStructure } from '../src/parsers/aiResumeParser.js'
import { parseResume } from '../src/parsers/resumeParser.js'
import { processUploadedResume } from '../src/services/resume.service.js'

const plainResume = `Morgan Rivera
morgan@example.com
Volunteer Coordinator
January 2020 – Present
Organized community events for 120 participants.
Budget tracking, Salesforce, Grant writing`

const transcript = `Morgan Rivera
morgan@example.com
Skills: Budget tracking, Salesforce, Grant writing
Experience
Volunteer Coordinator
January 2020 – Present
Organized community events for 120 participants.`

function setProviderKey(t, key, value) {
  const previous = process.env[key]
  process.env[key] = value
  t.after(() => {
    if (previous === undefined) delete process.env[key]
    else process.env[key] = previous
  })
}

const providerResponse = (content) => new Response(JSON.stringify({
  choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(content) } }],
}), { status: 200 })

async function withFile(originalname, data, check) {
  const dir = await mkdtemp(join(tmpdir(), 'resume-upload-'))
  const path = join(dir, originalname)
  await writeFile(path, data)
  try {
    await check({ originalname, path })
    assert.deepEqual(await readdir(dir), [])
  } finally {
    await rmdir(dir)
  }
}

function twoPagePdf() {
  const textPage = `BT /F1 11 Tf 45 740 Td (Morgan Rivera) Tj 0 -20 Td (morgan@example.com) Tj 0 -20 Td (Professional history) Tj 0 -20 Td (Volunteer Coordinator) Tj 0 -20 Td (January 2020 - Present) Tj 0 -20 Td (Organized community events for 120 participants.) Tj ET`
  const scanPage = 'q 0.1 0.1 0.1 rg 60 650 300 40 re f Q'
  const page = (stream) => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents ${stream} 0 R >>`
  const contents = (stream) => `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    page(6), page(7),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    contents(textPage), contents(scanPage),
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = pdf.length
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
    return String(offset).padStart(10, '0') + ' 00000 n \n'
  })
  const xref = pdf.length
  return pdf + `xref\n0 8\n0000000000 65535 f \n${offsets.join('')}trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
}

test('fills missing sections with grounded text and leaves ATS headings unchanged', async () => {
  const original = parseResume(plainResume)
  const review = await enrichResumeStructure(original, {
    available: () => true,
    analyze: async (prompt, payload) => {
      assert.doesNotMatch(payload, /Morgan Rivera|morgan@example.com/)
      return {
        experience: [[3, 4, 5, 999]],
        skills: [
          { line: 6, text: 'Budget tracking' },
          { line: 6, text: 'Sales' },
          { line: 6, text: 'Python' },
          { line: 999, text: 'Grant writing' },
        ],
        education: [[100, 101]],
      }
    },
  })
  assert.equal(review.aiStructured, true)
  assert.deepEqual(review.skills, ['Budget tracking'])
  assert.deepEqual(review.education, [])
  assert.equal(review.rawText, original.rawText)
  assert.deepEqual(review.headingsFound, [])
  assert.match(review.experience[0], /120 participants/)
})

test('keeps local extraction if the structuring provider is unavailable', async () => {
  const resume = parseResume(plainResume)
  assert.equal(await enrichResumeStructure(resume, {
    available: () => true,
    analyze: async () => { throw new Error('offline') },
  }), resume)
})

test('reads Markdown directly without sending well-structured text for AI parsing', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected network call') })
  await withFile('Resume.md', transcript.replace('Skills:', '**Skills**:').replace('Experience', '## Experience'), async file => {
    const result = await processUploadedResume(file)
    assert.equal(result.skills.length, 3)
    assert.equal(result.ocrPages, 0)
    assert.equal(fetch.mock.callCount(), 0)
  })
})

test('validates the image type and always removes temporary files', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected network call') })
  await withFile('Resume.png', transcript, async file => {
    await assert.rejects(processUploadedResume(file), { statusCode: 422 })
    assert.equal(fetch.mock.callCount(), 0)
  })
})

test('transcribes a PNG through the configured vision provider', async (t) => {
  setProviderKey(t, 'GROQ_API_KEY', 'mock-groq-key')
  let images = 0
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { messages } = JSON.parse(init.body)
    if (!Array.isArray(messages[1].content)) return providerResponse({})
    assert.match(messages[1].content[1].image_url.url, /^data:image\/png;base64,/)
    images++
    return providerResponse({ text: transcript })
  })
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/e2QAAAAASUVORK5CYII=', 'base64')
  await withFile('Resume.png', png, async file => {
    const result = await processUploadedResume(file)
    assert.equal(images, 1)
    assert.equal(result.ocrPages, 1)
    assert.equal(result.name, 'Morgan Rivera')
    assert.equal(result.skills.length, 3)
  })
})

test('renders only the unreadable page of a mixed PDF and preserves native text', async (t) => {
  setProviderKey(t, 'GROQ_API_KEY', 'mock-groq-key')
  let images = 0
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { messages } = JSON.parse(init.body)
    if (!Array.isArray(messages[1].content)) return providerResponse({})
    const image = messages[1].content[1].image_url.url
    assert.match(image, /^data:image\/jpeg;base64,\/9j\//)
    images++
    return providerResponse({ text: 'Skills: Budget tracking, Salesforce, Grant writing' })
  })
  await withFile('Resume.pdf', twoPagePdf(), async file => {
    const result = await processUploadedResume(file)
    assert.equal(images, 1)
    assert.equal(result.ocrPages, 1)
    assert.equal(result.unreadablePages, 0)
    assert.equal(result.skills.length, 3)
    assert.match(result.experience[0], /120 participants/)
  })
})

test('tries the other vision provider when the first returns an invalid transcription', async (t) => {
  setProviderKey(t, 'GROQ_API_KEY', 'mock-groq-key')
  setProviderKey(t, 'OPENROUTER_API_KEY', 'mock-openrouter-key')
  const providers = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { messages } = JSON.parse(init.body)
    assert.ok(Array.isArray(messages[1].content))
    const host = new URL(url).hostname
    providers.push(host)
    return providerResponse(host === 'api.groq.com' ? { text: ['invalid'] } : { text: transcript })
  })
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/e2QAAAAASUVORK5CYII=', 'base64')
  await withFile('Resume.png', png, async file => {
    const result = await processUploadedResume(file)
    assert.equal(result.skills.length, 3)
    assert.deepEqual(providers, ['api.groq.com', 'openrouter.ai'])
  })
})
