import { analyzeATS }       from '../agents/atsAgent.js'
import { analyzeRecruiter } from '../agents/recruiterAgent.js'
import { analyzeGrammar }   from '../agents/grammarAgent.js'
import { analyzeSkills }    from '../agents/skillsAgent.js'
import { analyzeProjects }  from '../agents/projectAgent.js'

/**
 * Orchestrates all 5 AI agents sequentially.
 * ragContext is optional and enriches every agent with:
 *   - jd:    { matchedKeywords, missingKeywords, topPriority, highPriority }
 *   - peers: [ { overallScore, atsScore, skillCount, summary } ]
 */
export const orchestrate = async (resume, analysis, scores, ragContext = null) => {
  console.log(`[AgentManager] Starting AI orchestration for: ${resume.name || 'Unknown'}`)
  if (ragContext?.jd) console.log(`[AgentManager] JD RAG active — ${ragContext.jd.matchedKeywords.length} matched, ${ragContext.jd.missingKeywords.length} missing`)
  if (ragContext?.peers?.length) console.log(`[AgentManager] Peer RAG active — ${ragContext.peers.length} similar resumes`)

  const ats       = await analyzeATS(resume, analysis, scores, ragContext)
  console.log('[AgentManager] ATS done')

  const recruiter = await analyzeRecruiter(resume, analysis, scores, ragContext)
  console.log('[AgentManager] Recruiter done')

  const grammar   = await analyzeGrammar(resume, analysis, scores)
  console.log('[AgentManager] Grammar done')

  const skills    = await analyzeSkills(resume, analysis, scores, ragContext)
  console.log('[AgentManager] Skills done')

  const projects  = await analyzeProjects(resume, analysis, scores, ragContext)
  console.log('[AgentManager] Projects done')

  console.log('[AgentManager] All AI agents done')

  return { ats, recruiter, grammar, skills, projects }
}
