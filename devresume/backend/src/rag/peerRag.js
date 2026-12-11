/**
 * Peer-RAG: finds similar past resumes in the DB to provide
 * benchmarking context to AI agents.
 */

import { embedText, findSimilarResumes, peerSummary, peerEmbeddingGroup } from './ragEngine.js'

export const buildPeerContext = async (resume, scores, reviewId = null) => {
  if (resume.skills.length < 3) return null

  try {
    const summaryText = peerSummary(resume)
    const emb   = await embedText(summaryText, 'search_query')
    const peers = await findSimilarResumes(emb, {
      domain:          peerEmbeddingGroup(scores.version),
      limit:           3,
      excludeReviewId: reviewId,
    })

    if (peers.length === 0) {
      console.log('[Peer-RAG] No similar resumes found yet — will be available after more analyses')
      return null
    }

    console.log(`[Peer-RAG] Found ${peers.length} similar resumes`)

    return {
      peers,
      currentEmbedding: emb,
    }
  } catch (err) {
    console.warn('[Peer-RAG] Failed to build peer context:', err.message)
    return null
  }
}
