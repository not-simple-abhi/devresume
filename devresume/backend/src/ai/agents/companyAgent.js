import { callAI } from '../../config/aiClient.js'
import { companySystemPrompt, companyUserPrompt, COMPANY_PROFILES, companyKeyFor } from '../prompts/company.prompt.js'
import { retrieveCompanyContext } from '../../rag/ragEngine.js'

export const SUPPORTED_COMPANIES = Object.values(COMPANY_PROFILES).map(({ name }) => name)

export const analyzeForCompany = async (analysis, company) => {
  const companyKey = companyKeyFor(company)

  if (!COMPANY_PROFILES[companyKey]) {
    throw new Error(`Company "${company}" not supported. Supported: ${SUPPORTED_COMPANIES.join(', ')}`)
  }

  try {
    // Build candidate skills text for RAG retrieval
    const skillsText = [
      ...analysis.skills.categorized.languages,
      ...analysis.skills.categorized.frameworks,
      ...analysis.skills.categorized.databases,
      ...analysis.skills.categorized.tools,
    ].join(', ')

    // RAG: retrieve relevant company knowledge chunks
    const ragKnowledge = await retrieveCompanyContext(COMPANY_PROFILES[companyKey].name, skillsText)

    console.log(`[Company Agent] ${company} — RAG knowledge: ${ragKnowledge ? 'loaded' : 'unavailable'}`)

    return await callAI(
      companySystemPrompt,
      companyUserPrompt(analysis, company, ragKnowledge)
    )
  } catch (error) {
    console.error(`[Company Agent] Error (${company}):`, error.message)
    throw new Error(`Company analysis failed for ${company}: ${error.message}`)
  }
}

export const analyzeForMultipleCompanies = async (analysis, companies) => {
  const results = await Promise.allSettled(
    companies.map(company => analyzeForCompany(analysis, company))
  )

  return results.map((result, index) => {
    if (result.status === 'fulfilled') return result.value
    return {
      company:         companies[index],
      error:           result.reason.message,
      readiness_score: 0,
      is_ready:        false,
      verdict:         'Analysis failed for this company',
    }
  })
}
