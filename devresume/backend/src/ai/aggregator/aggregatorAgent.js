const string = (value, fallback = '') => typeof value === 'string' ? value : fallback
const list = (value) => Array.isArray(value) ? value : []
const strings = (value) => list(value).filter(item => typeof item === 'string')

const stringsOrRecords = (value, titleKey, textKeys, listKeys = []) => list(value).flatMap(item => {
  if (typeof item === 'string') return [item]
  if (!item || typeof item[titleKey] !== 'string') return []
  return [{
    [titleKey]: item[titleKey],
    ...Object.fromEntries(textKeys.map(key => [key, string(item[key])])),
    ...Object.fromEntries(listKeys.map(key => [key, strings(item[key])])),
  }]
})

export const buildFinalReport = (resume, analysis, scores, { ats, recruiter, grammar, skills, projects }) => ({
  deterministicAnalysis: {
    scoringVersion: scores.version,
    overall: scores.overall,
    atsScore: scores.atsScore,
    label: scores.label,
    breakdown: scores.breakdown,
    maxBreakdown: scores.maxBreakdown,
    candidate: {
      name: resume.name || 'Unknown',
      email: resume.email || '',
      phone: resume.phone || '',
    },
    deductions: scores.topDeductions.map(deduction => deduction.reason),
    intelligence: {
      domain: 'general',
      keywordCoverage: null,
      coverageByDomain: {},
      matchedKeywords: [],
      missingKeywords: [],
      sectionsFound: analysis.atsFormat.sectionsFound,
      extraction: {
        ocrPages: resume.ocrPages || 0,
        unreadablePages: resume.unreadablePages || 0,
        aiStructured: resume.aiStructured === true,
      },
      skillCategories: analysis.skills.categorized,
      totalSkills: analysis.summary.totalSkills,
      totalProjects: analysis.summary.totalProjects,
      totalExperience: analysis.summary.totalExperience,
      projectScores: analysis.projects.projects.map(({ title, score, maxScore, issues }) => ({
        title, score, maxScore, issues,
      })),
    },
    actionableSteps: [...new Set(scores.topDeductions.map(deduction => deduction.reason))].slice(0, 5),
  },
  aiAnalysis: {
    ats: {
      scoreExplanation: string(ats.score_explanation),
      issues: strings(ats.ats_issues),
      keywordRecommendations: strings(ats.keyword_recommendations),
      formattingRecommendations: strings(ats.formatting_recommendations),
      quickWins: strings(ats.quick_wins),
    },
    recruiter: {
      summary: string(recruiter.summary),
      strengths: strings(recruiter.strengths),
      weaknesses: strings(recruiter.weaknesses),
      standoutPoints: strings(recruiter.standout_points),
      redFlags: strings(recruiter.red_flags),
      interviewReadiness: string(recruiter.interview_readiness, 'needs_work'),
    },
    grammar: {
      errors: list(grammar.errors).filter(item => item && typeof item === 'object').map(item => ({
        type: string(item.type),
        text: string(item.text || item.original),
        suggestion: string(item.suggestion),
      })),
      suggestions: strings(grammar.writing_suggestions),
      tone: string(grammar.tone, 'professional'),
      tenseConsistent: typeof grammar.tense_consistent === 'boolean' ? grammar.tense_consistent : true,
      writingQuality: string(grammar.overall_writing_quality, 'average'),
    },
    skills: {
      missingSkills: list(skills.missing_skills).flatMap(item => {
        if (typeof item === 'string') return [item]
        if (typeof item?.skill !== 'string') return []
        return [{ skill: item.skill, reason: string(item.reason), priority: string(item.priority), jd_required: item.jd_required === true }]
      }),
      learningRoadmap: strings(skills.learning_roadmap),
      quickWins: strings(skills.quick_wins),
      longTermGoals: strings(skills.long_term_goals),
    },
    projects: {
      suggestions: stringsOrRecords(projects.project_suggestions, 'project_name', ['current_issue', 'improved_description'], ['missing_elements']),
      recommendedProjects: stringsOrRecords(projects.recommended_projects, 'project_idea', ['description', 'why_valuable'], ['skills_demonstrated']),
      quickWins: strings(projects.quick_wins),
    },
  },
})
