/**
 * RAG Engine — core embedding + retrieval primitives
 * All three RAG pipelines (JD, Resume, Company) use these.
 */

import { Prisma } from '@prisma/client'
import prisma from '../database/client.js'

const COHERE_API_KEY = process.env.COHERE_API_KEY
const MODEL          = 'embed-english-v3.0'

// ─── Embed a single text via Cohere ──────────────────────────────────────────
export const embedText = async (text, inputType = 'search_query') => {
  if (!COHERE_API_KEY) throw new Error('COHERE_API_KEY not set')

  const res = await fetch('https://api.cohere.com/v1/embed', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${COHERE_API_KEY}`,
      'Content-Type':  'application/json',
    },
    body: JSON.stringify({
      texts:      [text.slice(0, 2048)], // stay within token limits
      model:      MODEL,
      input_type: inputType,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Cohere embed error ${res.status}: ${err}`)
  }

  const data = await res.json()
  return data.embeddings[0] // float[]
}

// ─── Embed multiple texts in one batch (max 96) ────────────────────────────
export const embedBatch = async (texts, inputType = 'search_document') => {
  if (!COHERE_API_KEY) throw new Error('COHERE_API_KEY not set')

  const batches = []
  for (let i = 0; i < texts.length; i += 96) {
    batches.push(texts.slice(i, i + 96))
  }

  const results = []
  for (const batch of batches) {
    const res = await fetch('https://api.cohere.com/v1/embed', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${COHERE_API_KEY}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        texts:      batch.map(t => t.slice(0, 2048)),
        model:      MODEL,
        input_type: inputType,
      }),
    })
    if (!res.ok) throw new Error(`Cohere batch embed error ${res.status}: ${await res.text()}`)
    const data = await res.json()
    results.push(...data.embeddings)
  }
  return results
}

// ─── Vector → postgres format ─────────────────────────────────────────────
export const toVec = (arr) => `[${arr.join(',')}]`

// ─── Keyword semantic search (existing) ───────────────────────────────────
export const searchKeywords = async (queryText, { threshold = 0.40, limit = 15, domain = null } = {}) => {
  const emb = await embedText(queryText, 'search_query')
  const vec  = toVec(emb)

  const domainFilter = domain
    ? Prisma.sql`AND kd.domain = ${domain}`
    : Prisma.empty

  const results = await prisma.$queryRaw`
    SELECT DISTINCT ON (k.id)
           k.id, k.keyword, k.category, k.weight,
           1 - (k.embedding <=> ${vec}::vector) AS similarity
    FROM   keywords k
    ${domain ? Prisma.sql`JOIN keyword_domains kd ON k.id = kd.keyword_id` : Prisma.empty}
    WHERE  k.embedding IS NOT NULL
      AND  1 - (k.embedding <=> ${vec}::vector) >= ${threshold}
      ${domainFilter}
    ORDER  BY k.id, k.embedding <=> ${vec}::vector
    LIMIT  ${limit}
  `

  return results.map(r => ({
    keyword:    r.keyword,
    category:   r.category,
    weight:     r.weight,
    similarity: parseFloat(r.similarity),
  }))
}

// ─── JD-RAG: extract structured skill signals from a job description ────────
export const retrieveJDContext = async (jdText) => {
  console.log('[RAG] Retrieving JD context...')

  // Embed the full JD
  const jdEmb = await embedText(jdText, 'search_query')
  const vec   = toVec(jdEmb)

  // Find keywords most semantically similar to the JD
  const jdKeywords = await prisma.$queryRawUnsafe(`
    SELECT k.keyword, k.category, k.weight,
           ROUND((1 - (k.embedding <=> $1::vector))::numeric, 3) AS similarity
    FROM   keywords k
    WHERE  k.embedding IS NOT NULL
      AND  1 - (k.embedding <=> $1::vector) >= 0.35
    ORDER  BY k.embedding <=> $1::vector
    LIMIT  30
  `, vec)

  const matched  = jdKeywords.map(k => ({ keyword: k.keyword, category: k.category, weight: k.weight, similarity: parseFloat(k.similarity) }))
  const matchedSet = new Set(matched.map(k => k.keyword.toLowerCase()))

  console.log(`[RAG] JD matched ${matched.length} keywords from DB`)
  return { matched, matchedSet, jdEmbedding: jdEmb }
}

// ─── Resume-RAG: find similar past resumes ────────────────────────────────
export const findSimilarResumes = async (resumeEmbedding, { domain, limit = 3, excludeReviewId = null } = {}) => {
  const vec = toVec(resumeEmbedding)

  const exclude = excludeReviewId ? Prisma.sql`AND review_id != ${excludeReviewId}` : Prisma.empty

  const results = await prisma.$queryRaw`
    SELECT re.review_id, re.domain, re.overall_score, re.ats_score,
           re.skill_count, re.resume_summary,
           1 - (re.embedding <=> ${vec}::vector) AS similarity
    FROM   resume_embeddings re
    WHERE  re.embedding IS NOT NULL
      AND  LOWER(re.domain) = LOWER(${domain})
      ${exclude}
      AND  1 - (re.embedding <=> ${vec}::vector) >= 0.50
    ORDER  BY re.embedding <=> ${vec}::vector
    LIMIT  ${limit}
  `

  return results.map(r => ({
    reviewId:    r.review_id,
    domain:      r.domain,
    overallScore: parseInt(r.overall_score),
    atsScore:    parseInt(r.ats_score),
    skillCount:  parseInt(r.skill_count),
    summary:     r.resume_summary,
    similarity:  parseFloat(r.similarity),
  }))
}

// ─── Resume-RAG: store a resume embedding after analysis ──────────────────
export const storeResumeEmbedding = async ({ reviewId, resume, analysis, scores }) => {
  try {
    // Build a rich summary text to embed
    const summaryText = [
      `${analysis.keywords.detectedDomain} engineer`,
      `Skills: ${resume.skills.slice(0, 15).join(', ')}`,
      `Experience: ${resume.experience.length} entries`,
      `Projects: ${resume.projects.length} projects`,
      `Keyword coverage: ${analysis.keywords.coveragePercent}%`,
      `Matched: ${analysis.keywords.matchedKeywords.slice(0, 10).join(', ')}`,
    ].join('. ')

    const emb = await embedText(summaryText, 'search_document')
    const vec = toVec(emb)

    await prisma.$executeRawUnsafe(`
      INSERT INTO resume_embeddings
        (review_id, domain, overall_score, ats_score, skill_count, resume_summary, embedding)
      VALUES ($1, $2, $3, $4, $5, $6, $7::vector)
      ON CONFLICT (review_id) DO UPDATE SET
        domain        = EXCLUDED.domain,
        overall_score = EXCLUDED.overall_score,
        ats_score     = EXCLUDED.ats_score,
        skill_count   = EXCLUDED.skill_count,
        resume_summary = EXCLUDED.resume_summary,
        embedding     = EXCLUDED.embedding
    `, reviewId, analysis.keywords.detectedDomain, scores.overall, scores.atsScore,
       resume.skills.length, summaryText, vec)

    console.log(`[RAG] Stored resume embedding for review ${reviewId}`)
  } catch (err) {
    // Non-fatal — don't break the analysis flow
    console.warn('[RAG] Failed to store resume embedding:', err.message)
  }
}

// ─── Company-RAG: retrieve knowledge chunks for a company ────────────────
export const retrieveCompanyContext = async (company, resumeSkillsText) => {
  try {
    // Check if company knowledge exists
    const count = await prisma.$queryRawUnsafe(
      `SELECT COUNT(*) as cnt FROM company_knowledge WHERE company = $1`, company
    )
    if (parseInt(count[0].cnt) === 0) return null

    // Embed the candidate's skills to find relevant company knowledge
    const queryEmb = await embedText(resumeSkillsText, 'search_query')
    const vec      = toVec(queryEmb)

    const chunks = await prisma.$queryRawUnsafe(`
      SELECT chunk_type, content,
             1 - (embedding <=> $1::vector) AS similarity
      FROM   company_knowledge
      WHERE  company = $2
        AND  embedding IS NOT NULL
      ORDER  BY embedding <=> $1::vector
      LIMIT  6
    `, vec, company)

    if (chunks.length === 0) return null

    const context = chunks.map(c => `[${c.chunk_type.toUpperCase()}]\n${c.content}`).join('\n\n')
    console.log(`[RAG] Retrieved ${chunks.length} company knowledge chunks for ${company}`)
    return context
  } catch (err) {
    console.warn('[RAG] Company context retrieval failed:', err.message)
    return null
  }
}
