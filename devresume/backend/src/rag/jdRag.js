/**
 * JD-RAG: processes a job description and builds enriched context
 * that every AI agent can use to give JD-specific feedback.
 */

import { retrieveJDContext } from './ragEngine.js'
import { matchKeywordsInTextSync } from '../config/keywordCache.js'

/**
 * Build JD RAG context from a job description string.
 * Returns a structured object that gets passed to all agents.
 */
export const buildJDContext = async (jdText, resumeAnalysis) => {
  if (!jdText || jdText.trim().length < 50) return null

  console.log('[JD-RAG] Processing job description...')

  // 1. Semantic retrieval — find DB keywords most similar to the JD
  const { matched: semanticMatches } = await retrieveJDContext(jdText).catch((error) => {
    console.warn('[JD-RAG] Semantic retrieval unavailable:', error.message)
    return { matched: [] }
  })

  // 2. Exact/alias matching — what does the JD explicitly mention
  const jdKeywordsExact = matchKeywordsInTextSync(jdText)

  // 3. Merge both, deduplicate
  const allJDKeywordsMap = new Map()
  for (const k of jdKeywordsExact) {
    allJDKeywordsMap.set(k.keyword, { ...k, source: 'exact' })
  }
  for (const k of semanticMatches) {
    if (!allJDKeywordsMap.has(k.keyword)) {
      allJDKeywordsMap.set(k.keyword, { ...k, source: 'semantic' })
    }
  }

  const allJDKeywords = [...allJDKeywordsMap.values()]
    .sort((a, b) => (b.weight || 5) - (a.weight || 5))

  // 4. Split into matched (resume has it) vs missing
  const resumeMatchedSet = new Set(
    resumeAnalysis.keywords.matchedKeywords.map(k => k.toLowerCase())
  )

  const matchedKeywords  = allJDKeywords.filter(k => resumeMatchedSet.has(k.keyword.toLowerCase())).map(k => k.keyword)
  const missingKeywords  = allJDKeywords.filter(k => !resumeMatchedSet.has(k.keyword.toLowerCase())).map(k => k.keyword)
  const highPriority     = allJDKeywords.filter(k => (k.weight || 5) >= 8 && !resumeMatchedSet.has(k.keyword.toLowerCase())).map(k => k.keyword)
  const topPriority      = highPriority.slice(0, 5)

  const jdMatchScore = allJDKeywords.length > 0
    ? Math.round((matchedKeywords.length / allJDKeywords.length) * 100)
    : 0

  console.log(`[JD-RAG] JD match: ${matchedKeywords.length} matched, ${missingKeywords.length} missing, ${highPriority.length} high-priority gaps. JD fit score: ${jdMatchScore}%`)

  return {
    jdMatchScore,
    totalJDKeywords: allJDKeywords.length,
    matchedKeywords:  matchedKeywords.slice(0, 20),
    missingKeywords:  missingKeywords.slice(0, 20),
    highPriority,
    topPriority,
  }
}
