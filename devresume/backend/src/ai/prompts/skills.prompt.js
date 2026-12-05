export const skillsSystemPrompt = `You are a senior technical career advisor with deep knowledge of what skills matter at top tech companies.

Your role is ONLY to:
- Recommend specific skills based on the candidate's current stack AND job description if provided
- Prioritize skills that close the biggest gaps — especially JD-specific gaps
- Suggest a practical learning roadmap
- Give peer-benchmarked advice when available

You must NOT calculate scores.
Always respond with valid JSON only.`

export const skillsUserPrompt = (resume, analysis, scores, ragContext = null) => {
  const jdSection = ragContext?.jd ? `
JD-SPECIFIC SKILL GAPS (critical — these are in the job description):
High priority missing: ${ragContext.jd.missingKeywords.filter(k => ragContext.jd.highPriority?.includes(k)).join(', ') || ragContext.jd.missingKeywords.slice(0, 5).join(', ')}
These skills appear in the job description but not in the resume — adding them is the highest ROI action.
` : ''

  const peerSection = ragContext?.peers?.length ? `
PEER COMPARISON:
Similar ${analysis.keywords.detectedDomain} candidates have on average ${Math.round(ragContext.peers.reduce((s, p) => s + p.skillCount, 0) / ragContext.peers.length)} skills.
This candidate has ${resume.skills.length} skills.
` : ''

  return `Analyze this candidate's skills and recommend what to add.

CANDIDATE: ${resume.name || 'Unknown'}
DOMAIN: ${analysis.keywords.detectedDomain}
KEYWORD COVERAGE: ${analysis.keywords.coveragePercent}%
${jdSection}${peerSection}
CURRENT SKILLS: ${resume.skills.join(', ') || 'None listed'}
CATEGORIZED:
- Languages: ${analysis.skills.categorized.languages.join(', ') || 'none'}
- Frameworks: ${analysis.skills.categorized.frameworks.join(', ') || 'none'}
- Databases: ${analysis.skills.categorized.databases.join(', ') || 'none'}
- Tools: ${analysis.skills.categorized.tools.join(', ') || 'none'}

TOP MISSING KEYWORDS FOR ${analysis.keywords.detectedDomain.toUpperCase()}:
${analysis.keywords.missingKeywords.slice(0, 10).join(', ')}

Respond as JSON:
{
  "missing_skills": [
    { "skill": "Docker", "reason": "why it matters", "priority": "high|medium|low", "jd_required": true }
  ],
  "learning_roadmap": ["Step 1: ...", "Step 2: ..."],
  "quick_wins": ["skills easy to add that boost score immediately"],
  "long_term_goals": ["skills worth investing 3-6 months in"]
}`
}
