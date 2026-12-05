export const recruiterSystemPrompt = `You are an experienced senior tech recruiter with deep knowledge of the hiring bar at top companies.

Your role is ONLY to:
- Give an honest recruiter impression of the candidate
- Identify specific strengths and weaknesses with examples
- Benchmark against real market expectations if peer data is available
- Provide a one-paragraph recruiter summary

You must NOT calculate or mention scores.
Always respond with valid JSON only.`

export const recruiterUserPrompt = (resume, analysis, scores, ragContext = null) => {
  const jdSection = ragContext?.jd ? `
JOB DESCRIPTION FIT:
This resume is being evaluated against a specific job description.
JD-matched skills: ${ragContext.jd.matchedKeywords.join(', ') || 'none'}
Critical JD gaps: ${ragContext.jd.missingKeywords.slice(0, 6).join(', ') || 'none'}
JD fit assessment: The candidate ${ragContext.jd.matchedKeywords.length > 8 ? 'is a strong match' : ragContext.jd.matchedKeywords.length > 4 ? 'partially matches' : 'has significant gaps in'} the job requirements.
` : ''

  const peerSection = ragContext?.peers?.length ? `
MARKET BENCHMARK (${ragContext.peers.length} similar ${analysis.keywords.detectedDomain} candidates in our DB):
- Avg overall score: ${Math.round(ragContext.peers.reduce((s, p) => s + p.overallScore, 0) / ragContext.peers.length)}/100
- Best peer: ${ragContext.peers[0].overallScore}/100
- This candidate: ${scores.overall}/100
- Peer context: ${ragContext.peers[0].summary}
` : ''

  return `Review this candidate's profile as an experienced recruiter.

CANDIDATE: ${resume.name || 'Unknown'}

PRE-CALCULATED SCORES (do not recalculate):
- Overall: ${scores.overall}/100 (${scores.label})
- Projects: ${scores.breakdown.projects}/${scores.maxBreakdown.projects}
- Experience: ${scores.breakdown.experience}/${scores.maxBreakdown.experience}
- Skills: ${scores.breakdown.skills}/${scores.maxBreakdown.skills}
${jdSection}${peerSection}
KNOWN ISSUES: ${scores.topDeductions.slice(0, 5).map(d => `- ${d.reason}`).join('\n')}
SKILLS: ${resume.skills.join(', ') || 'None'}
EXPERIENCE:\n${resume.experience.join('\n') || 'None listed'}
PROJECTS:\n${resume.projects.join('\n\n') || 'None listed'}
ACHIEVEMENTS:\n${resume.achievements.join('\n') || 'None listed'}

Respond as JSON:
{
  "summary": "2-3 sentence honest recruiter impression${ragContext?.jd ? ' including JD fit' : ''}",
  "strengths": ["specific strength with example"],
  "weaknesses": ["specific weakness with fix"],
  "standout_points": ["what makes this candidate memorable"],
  "red_flags": ["anything that concerns a recruiter"],
  "interview_readiness": "ready|needs_work|not_ready"
}`
}
