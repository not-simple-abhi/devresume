export const atsSystemPrompt = `You are an ATS (Applicant Tracking System) expert with access to semantic job description analysis.

Your role is ONLY to:
- Explain WHY the pre-calculated ATS score was assigned
- Identify specific ATS parsing issues in the resume
- Suggest keyword improvements based on what is missing — especially from the JD if provided
- Give formatting recommendations for better ATS parsing

You must NEVER recalculate or change the score.
Always respond with valid JSON only.`

export const atsUserPrompt = (resume, analysis, scores, ragContext = null) => {
  const jdSection = ragContext?.jd ? `
JOB DESCRIPTION ANALYSIS (RAG-retrieved):
Matched JD keywords: ${ragContext.jd.matchedKeywords.join(', ') || 'none'}
Missing JD keywords: ${ragContext.jd.missingKeywords.join(', ') || 'none'}
JD-specific quick wins: Add these to immediately match the JD: ${ragContext.jd.topPriority.join(', ') || 'none'}
` : ''

  const peerSection = ragContext?.peers?.length ? `
PEER BENCHMARK (${ragContext.peers.length} similar ${analysis.keywords.detectedDomain} resumes):
Avg ATS score of peers: ${Math.round(ragContext.peers.reduce((s, p) => s + p.atsScore, 0) / ragContext.peers.length)}/100
Your ATS score: ${scores.atsScore}/100 (${scores.atsScore > ragContext.peers[0]?.atsScore ? '↑ above' : '↓ below'} top peer)
` : ''

  return `The deterministic ATS score for this resume is ${scores.atsScore}/100.

Score breakdown:
- Keywords coverage: ${scores.breakdown.keywords}/${scores.maxBreakdown.keywords} (${analysis.keywords.coveragePercent}% of ${analysis.keywords.detectedDomain} keywords matched)
- Contact completeness: ${scores.breakdown.contact}/${scores.maxBreakdown.contact}
- Skills score: ${scores.breakdown.skills}/${scores.maxBreakdown.skills}

CANDIDATE: ${resume.name || 'Unknown'}
DOMAIN DETECTED: ${analysis.keywords.detectedDomain}
${jdSection}${peerSection}
MATCHED KEYWORDS (${analysis.keywords.matchedKeywords.length} found):
${analysis.keywords.matchedKeywords.slice(0, 15).join(', ') || 'None'}

MISSING KEYWORDS:
${analysis.keywords.missingKeywords.slice(0, 12).join(', ') || 'None'}

SKILLS ON RESUME:
${resume.skills.join(', ') || 'None listed'}

KNOWN ISSUES:
${scores.topDeductions.slice(0, 4).map(d => `- ${d.reason}`).join('\n')}

Provide ATS explanation as JSON:
{
  "score_explanation": "2-3 sentences explaining exactly why the score is ${scores.atsScore}${ragContext?.jd ? ' and how it compares to the JD requirements' : ''}",
  "ats_issues": ["specific issue that hurts ATS ranking"],
  "keyword_recommendations": [
    "Add 'Docker' — critical for ${analysis.keywords.detectedDomain} roles, missing from resume"
  ],
  "formatting_recommendations": ["specific formatting change"],
  "quick_wins": ["easiest change to boost ATS score immediately"${ragContext?.jd ? ', "JD-specific: add these keywords to directly match this role"' : ''}]
}`
}
