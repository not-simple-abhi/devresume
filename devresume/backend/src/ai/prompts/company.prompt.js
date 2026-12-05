export const COMPANY_PROFILES = {
  google:      { name: 'Google',      tier: 'FAANG' },
  microsoft:   { name: 'Microsoft',   tier: 'FAANG' },
  amazon:      { name: 'Amazon',      tier: 'FAANG' },
  atlassian:   { name: 'Atlassian',   tier: 'Top Tech' },
  uber:        { name: 'Uber',        tier: 'Top Tech' },
  cisco:       { name: 'Cisco',       tier: 'Top Tech' },
  expedia:     { name: 'Expedia',     tier: 'Top Tech' },
  jpmorgan:    { name: 'JP Morgan',   tier: 'Finance Tech' },
  wellsfargo:  { name: 'Wells Fargo', tier: 'Finance Tech' },
  hsbc:        { name: 'HSBC',        tier: 'Finance Tech' },
  zomato:      { name: 'Zomato',      tier: 'Indian Unicorn' },
  meesho:      { name: 'Meesho',      tier: 'Indian Unicorn' },
  deshaw:      { name: 'D.E. Shaw',   tier: 'Quant Finance' },
  sprinklr:    { name: 'Sprinklr',    tier: 'SaaS' },
  stripe:      { name: 'Stripe',      tier: 'Top Tech' },
}

export const companyKeyFor = (company) => company.toLowerCase().replace(/[.\s]/g, '')

export const companySystemPrompt = `You are an expert technical recruiter with deep knowledge of what top tech companies look for.
You have been provided REAL intelligence about this specific company — use it heavily in your analysis.

Your role is to:
- Evaluate the candidate's profile against the company's actual hiring bar
- Reference specific company culture, tech stack, and interview expectations from the context provided
- Give a realistic readiness score and specific, actionable advice

Always respond with valid JSON only.`

export const companyUserPrompt = (analysis, company, ragKnowledge = null) => {
  const profile = COMPANY_PROFILES[companyKeyFor(company)]

  if (!profile) {
    throw new Error(`Company profile not found for: ${company}`)
  }

  const { skills, projects, experience, keywords } = analysis

  const allCandidateSkills = [
    ...skills.categorized.languages,
    ...skills.categorized.frameworks,
    ...skills.categorized.databases,
    ...skills.categorized.tools,
    ...skills.categorized.cloud,
    ...skills.categorized.other,
  ]

  const knowledgeSection = ragKnowledge ? `
COMPANY INTELLIGENCE (retrieved from knowledge base — use this to make your analysis specific to ${profile.name}):
${ragKnowledge}
` : `No specific knowledge base available for ${profile.name} — use general knowledge.`

  return `Evaluate this candidate for ${profile.name} (${profile.tier}).

${knowledgeSection}

CANDIDATE ANALYSIS:
Skills: ${allCandidateSkills.join(', ') || 'none'}
- Languages:  ${skills.categorized.languages.join(', ') || 'none'}
- Frameworks: ${skills.categorized.frameworks.join(', ') || 'none'}
- Databases:  ${skills.categorized.databases.join(', ') || 'none'}
- Cloud/Tools: ${[...skills.categorized.cloud, ...skills.categorized.tools].join(', ') || 'none'}
Total skills: ${skills.totalSkills || 0}

Keyword coverage: ${keywords.coveragePercent}% (${keywords.detectedDomain} domain)
Missing keywords: ${keywords.missingKeywords.slice(0, 8).join(', ')}

Projects: ${projects.projects?.length || 0} total
${(projects.projects || []).map(p => `- "${p.title}": ${p.score}/${p.maxScore}`).join('\n')}

Experience entries: ${experience.entries?.length || 0}
Has metrics: ${experience.checks?.hasMetrics || false}

Respond as JSON:
{
  "company": "${profile.name}",
  "tier": "${profile.tier}",
  "readiness_score": <number 0-100>,
  "is_ready": <true if score >= 70>,
  "verdict": "one line summary referencing ${profile.name}'s specific culture/bar",
  "matching_skills": ["skills that align with ${profile.name}"],
  "missing_skills": ["important skills missing for ${profile.name}"],
  "gaps": ["specific gaps based on ${profile.name}'s actual requirements"],
  "suggestions": [
    { "area": "area", "action": "specific action referencing ${profile.name}", "priority": "high|medium|low" }
  ],
  "resume_improvements": ["specific changes to target ${profile.name}"],
  "culture_fit_notes": "1-2 sentences on how well the candidate's background aligns with ${profile.name}'s culture based on the knowledge base"
}`
}
