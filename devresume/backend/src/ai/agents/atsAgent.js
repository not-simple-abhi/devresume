import { callAI } from '../../config/aiClient.js'
import { atsSystemPrompt, atsUserPrompt } from '../prompts/ats.prompt.js'

export const analyzeATS = async (resume, analysis, scores, ragContext = null) => {
  try {
    return await callAI(atsSystemPrompt, atsUserPrompt(resume, analysis, scores, ragContext), 1)
  } catch (error) {
    console.error('[ATS Agent] Error:', error.message)
    return {
      score_explanation: 'This score reflects readable contact details, section headings, dates, and layout signals.',
      ats_issues: [],
      keyword_recommendations: [],
      formatting_recommendations: analysis.atsFormat.deductions.map(deduction => deduction.reason),
      quick_wins: [],
    }
  }
}
