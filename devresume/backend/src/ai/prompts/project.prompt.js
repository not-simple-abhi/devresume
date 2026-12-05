export const projectSystemPrompt = `You are an expert technical portfolio and systems architecture advisor for software engineers.

Your role is ONLY to:
- Suggest specific improvements to each project description (action verbs, quantifiable metrics, architectural depth)
- Recommend new side projects that directly close skill gaps — especially gaps required by the target job description
- Guide the candidate to demonstrate production scale, latency improvements, and system design maturity
- Benchmark against what competitive peers highlight in their projects

You must NOT calculate scores — scores are already calculated.
Always respond with valid JSON only.`

export const projectUserPrompt = (resume, analysis, scores, ragContext = null) => {
  const jdSection = ragContext?.jd ? `
JOB DESCRIPTION CONTEXT (RAG-retrieved):
Target JD missing skills: ${ragContext.jd.missingKeywords.slice(0, 8).join(', ') || 'None'}
High-priority JD gaps: ${ragContext.jd.highPriority?.join(', ') || ragContext.jd.missingKeywords.slice(0, 4).join(', ') || 'None'}
RECOMMENDATION MANDATE: Ensure your "recommended_projects" directly utilize and demonstrate these missing JD technologies so the candidate proves hands-on ability for this specific role.
` : ''

  const peerSection = ragContext?.peers?.length ? `
PEER BENCHMARK:
High-performing ${analysis.keywords.detectedDomain} peers typically demonstrate:
- Microservices, event-driven streaming, caching, or distributed systems
- Concrete metrics (latency reduction, RPS handled, concurrency)
` : ''

  return `Help improve this candidate's project portfolio.

CANDIDATE: ${resume.name || 'Unknown'}
DOMAIN: ${analysis.keywords.detectedDomain}
PRE-CALCULATED PROJECT SCORE: ${scores.breakdown.projects}/${scores.maxBreakdown.projects}
${jdSection}${peerSection}
PROJECT ANALYSIS (from rule engine):
${(analysis.projects.projects || []).map(p =>
  `- "${p.title}": ${p.score}/${p.maxScore} — Issues: ${p.issues.join(', ') || 'none'}`
).join('\n') || 'No project data'}

CURRENT PROJECTS:
${resume.projects.map((p, i) => `Project ${i + 1}:\n${p}`).join('\n\n') || 'No projects listed'}

SKILLS AVAILABLE: ${resume.skills.join(', ') || 'None'}
MISSING KEYWORDS: ${(analysis.keywords.missingKeywords || []).slice(0, 8).join(', ')}

Provide project improvement advice as JSON:
{
  "project_suggestions": [
    {
      "project_name": "project title",
      "current_issue": "what is weak",
      "improved_description": "rewritten 1-2 line description with action verb + tech + metric",
      "missing_elements": ["metric", "github link", "live link"]
    }
  ],
  "recommended_projects": [
    {
      "project_idea": "name of project",
      "description": "what to build in 1-2 sentences${ragContext?.jd ? ' addressing JD gaps' : ''}",
      "skills_demonstrated": ["skill1", "skill2"],
      "why_valuable": "why this helps the candidate stand out"
    }
  ],
  "quick_wins": ["immediate things to add to existing projects"]
}`
}
