import prisma from '../database/client.js'
import { processUploadedResume } from './resume.service.js'
import { orchestrate } from '../ai/orchestrator/agentManager.js'
import { analyzeResume } from '../intelligence/resumeAnalyzer.js'
import { calculateScore } from '../ruleEngine/calculateScore.js'
import { buildFinalReport } from '../ai/aggregator/aggregatorAgent.js'
import { analyzeForCompany, analyzeForMultipleCompanies, SUPPORTED_COMPANIES } from '../ai/agents/companyAgent.js'
import { buildJDContext } from '../rag/jdRag.js'
import { buildPeerContext } from '../rag/peerRag.js'
import { storeResumeEmbedding } from '../rag/ragEngine.js'

// ─── Core analysis pipeline ──────────────────────────────────────────────────
const runAgents = async (resume, options = {}) => {
  const { jdText = null, reviewId = null } = options

  console.log('[ReviewService] Running Intelligence Engine...')
  const analysis = analyzeResume(resume, { includeCatalog: false })

  console.log('[ReviewService] Calculating scores...')
  const scores = calculateScore(analysis)

  // ── Build RAG context (runs in parallel for speed) ──
  console.log('[ReviewService] Building RAG context...')
  const [jdContext, peerContext] = await Promise.all([
    jdText ? buildJDContext(jdText, resume) : Promise.resolve(null),
    buildPeerContext(resume, scores, reviewId),
  ])

  // Merge into unified ragContext for agents
  const ragContext = (jdContext || peerContext?.peers?.length)
    ? {
        jd:    jdContext,
        peers: peerContext?.peers || [],
      }
    : null

  if (ragContext) {
    console.log(`[ReviewService] RAG enrichment: JD=${!!jdContext}, Peers=${peerContext?.peers?.length || 0}`)
  }

  console.log('[ReviewService] Running AI agents...')
  const aiReport = await orchestrate(resume, analysis, scores, ragContext)

  console.log('[ReviewService] Building final report...')
  const report = buildFinalReport(resume, analysis, scores, aiReport)

  // Attach RAG metadata to report
  const peerList = peerContext?.peers || []
  const hasPeers = peerList.length > 0
  const peerAvgOverall = hasPeers
    ? Math.round(peerList.reduce((s, p) => s + p.overallScore, 0) / peerList.length)
    : null
  const peerAvgAts = hasPeers
    ? Math.round(peerList.reduce((s, p) => s + p.atsScore, 0) / peerList.length)
    : null
  const peerAvgSkills = hasPeers
    ? Math.round(peerList.reduce((s, p) => s + p.skillCount, 0) / peerList.length)
    : null

  report.ragContext = {
    jdAnalysis: jdContext ? {
      jdMatchScore:    jdContext.jdMatchScore,
      method:          jdContext.method,
      matchedKeywords: jdContext.matchedKeywords,
      missingKeywords: jdContext.missingKeywords,
      topPriority:     jdContext.topPriority,
      totalJDKeywords: jdContext.totalJDKeywords,
    } : null,
    hasPeerBenchmark: hasPeers,
    peerCount:        peerList.length,
    peerBenchmark: hasPeers ? {
      peerAvgOverall,
      peerAvgAts,
      peerAvgSkills,
      peers: peerList.map(p => ({
        overallScore: p.overallScore,
        atsScore:     p.atsScore,
        skillCount:   p.skillCount,
        summary:      p.summary,
        similarity:   p.similarity,
      })),
    } : null,
  }

  return { report, scores }
}

// ─── Guest analysis ───────────────────────────────────────────────────────────
export const analyzeGuest = async (file, options = {}) => {
  const resume = await processUploadedResume(file)
  const { report } = await runAgents(resume, options)

  return {
    ...report,
    parsedInfo: {
      name:            resume.name,
      email:           resume.email,
      phone:           resume.phone,
      skillsFound:     resume.skills.length,
      projectsFound:   resume.projects.length,
      experienceFound: resume.experience.length,
    },
  }
}

// ─── Authenticated analysis (saves to DB + stores embedding) ─────────────────
export const analyzeAndSave = async (file, userId, options = {}) => {
  const resume = await processUploadedResume(file)
  const { report, scores } = await runAgents(resume, options)

  const saved = await prisma.review.create({
    data: {
      userId,
      resumeName:   file.originalname,
      atsScore:     report.deterministicAnalysis.atsScore,
      overallScore: report.deterministicAnalysis.overall,
      reportJson:   report,
    },
  })

  // Store resume embedding for future peer RAG (non-blocking)
  storeResumeEmbedding({ reviewId: saved.id, resume, scores })
    .catch(err => console.warn('[ReviewService] Embedding store failed:', err.message))

  return {
    ...report,
    reviewId: saved.id,
    parsedInfo: {
      name:            resume.name,
      email:           resume.email,
      phone:           resume.phone,
      skillsFound:     resume.skills.length,
      projectsFound:   resume.projects.length,
      experienceFound: resume.experience.length,
    },
  }
}

// ─── History / CRUD ───────────────────────────────────────────────────────────
export const getUserHistory = async (userId) => {
  return await prisma.review.findMany({
    where:   { userId },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true, resumeName: true, atsScore: true,
      overallScore: true, reportJson: true, createdAt: true,
    },
  })
}

export const getReviewById = async (reviewId, userId) => {
  const review = await prisma.review.findFirst({ where: { id: reviewId, userId } })
  if (!review) {
    const err = new Error('Review not found')
    err.statusCode = 404
    throw err
  }
  return review
}

export const deleteReview = async (reviewId, userId) => {
  const review = await prisma.review.findFirst({ where: { id: reviewId, userId } })
  if (!review) {
    const err = new Error('Review not found')
    err.statusCode = 404
    throw err
  }
  await prisma.review.delete({ where: { id: reviewId } })
  await prisma.$executeRawUnsafe(`DELETE FROM resume_embeddings WHERE review_id = $1`, reviewId).catch(() => {})
  return { message: 'Review deleted' }
}

export const getTotalReviewCount = async () => prisma.review.count()

// ─── Company fit ──────────────────────────────────────────────────────────────
export const analyzeForCompanyGuest = async (file, company) => {
  const resume   = await processUploadedResume(file)
  const analysis = analyzeResume(resume)
  return await analyzeForCompany(analysis, company)
}

export const analyzeForCompaniesGuest = async (file, companies) => {
  const resume   = await processUploadedResume(file)
  const analysis = analyzeResume(resume)
  return await analyzeForMultipleCompanies(analysis, companies)
}

export const getSupportedCompanies = () => SUPPORTED_COMPANIES
