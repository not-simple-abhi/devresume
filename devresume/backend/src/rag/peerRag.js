/**
 * Peer-RAG: finds similar past resumes in the DB to provide
 * benchmarking context to AI agents.
 */

import { embedText, findSimilarResumes } from './ragEngine.js'

/**
 * Build peer RAG context for a resume being analyzed.
 * @param {object} resume     - parsed resume
 * @param {object} analysis   - intelligence engine output
 * @param {string} reviewId   - current review ID (to exclude from peers)
 */
export const buildPeerContext = async (resume, analysis, reviewId = null) => {
  try {
    // Build embedding text for this resume
    const summaryText = [
      `${analysis.keywords.detectedDomain} engineer`,
      `Skills: ${resume.skills.slice(0, 15).join(', ')}`,
      `Keyword coverage: ${analysis.keywords.coveragePercent}%`,
      `Matched: ${analysis.keywords.matchedKeywords.slice(0, 10).join(', ')}`,
    ].join('. ')

    const emb   = await embedText(summaryText, 'search_query')
    const peers = await findSimilarResumes(emb, {
      domain:          analysis.keywords.detectedDomain,
      limit:           3,
      excludeReviewId: reviewId,
    })

    if (peers.length === 0) {
      console.log('[Peer-RAG] No similar resumes found yet — will be available after more analyses')
      return null
    }

    console.log(`[Peer-RAG] Found ${peers.length} similar ${analysis.keywords.detectedDomain} resumes`)

    return {
      peers,
      currentEmbedding: emb,
    }
  } catch (err) {
    console.warn('[Peer-RAG] Failed to build peer context:', err.message)
    return null
  }
}
