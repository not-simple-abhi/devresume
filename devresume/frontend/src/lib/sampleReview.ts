import type { ReviewReport } from '@/types/review.types'

export const sampleReview: ReviewReport = {
  deterministicAnalysis: {
    overall: 78,
    atsScore: 86,
    label: 'Strong draft',
    candidate: { name: 'Riley Chen', email: '', phone: '' },
    breakdown: { experience: 22, projects: 18, skills: 20, formatting: 18 },
    maxBreakdown: { experience: 30, projects: 25, skills: 25, formatting: 20 },
    deductions: ['Two project bullets describe features without saying what improved.'],
    intelligence: {
      domain: 'Full-stack engineering',
      keywordCoverage: 75,
      coverageByDomain: { frontend: 90, backend: 75, infrastructure: 60 },
      matchedKeywords: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'Git'],
      missingKeywords: ['CI/CD', 'Accessibility'],
      skillCategories: {
        languages: ['TypeScript', 'JavaScript', 'Python'],
        frameworks: ['React', 'Next.js', 'Node.js'],
        tools: ['Git', 'Docker', 'PostgreSQL'],
      },
      totalSkills: 9,
      totalProjects: 2,
      totalExperience: 2,
      projectScores: [
        { title: 'Checkout performance', score: 11, maxScore: 14, issues: ['Clarify how you measured page speed.'] },
        { title: 'Background jobs dashboard', score: 7, maxScore: 11, issues: ['Explain who used the dashboard and what they could do faster.'] },
      ],
    },
    actionableSteps: [
      'Lead with the checkout result. A 42% reduction in load time is your strongest evidence.',
      'Give the monitoring dashboard a concrete outcome, such as time saved during incident triage.',
      'Name the test tools you used and what they covered.',
    ],
  },
  aiAnalysis: {
    ats: {
      scoreExplanation: 'The resume uses recognizable section headings and a straightforward skills list. The target role also asks for accessibility and delivery experience, which the draft leaves unclear.',
      issues: ['Some bullets make it hard to tell which tooling you used.'],
      keywordRecommendations: ['Mention accessibility checks or CI/CD if you can point to work you did.'],
      formattingRecommendations: ['Use one date format throughout your experience section.'],
      quickWins: ['Spell out continuous integration on first use.'],
    },
    recruiter: {
      summary: 'Riley shows a strong full-stack foundation and a clear performance win. The other bullets would be stronger with a sense of scale, ownership, and who benefited.',
      strengths: ['The checkout bullet pairs a technical decision with a measurable result.', 'The skills section is easy to scan.'],
      weaknesses: ['The monitoring project leaves its impact open to interpretation.'],
      standoutPoints: ['Cut checkout load time by 42% through caching and query optimization.'],
      redFlags: [],
      interviewReadiness: 'needs_work',
    },
    grammar: {
      errors: [{ original: 'Responsible for building a dashboard.', suggestion: 'Built a dashboard to monitor failed background jobs.' }],
      suggestions: ['Use direct verbs such as built, shipped, or reduced.'],
      tone: 'Direct and technical',
      tenseConsistent: true,
      writingQuality: 'good',
    },
    skills: {
      missingSkills: [
        { skill: 'Accessibility', reason: 'The example role asks for accessible React interfaces.', priority: 'high', jd_required: true },
        { skill: 'Component testing', reason: 'Test experience is mentioned without examples.', priority: 'medium', jd_required: true },
      ],
      learningRoadmap: ['Audit a React project with keyboard navigation and add regression tests for the issues you fix.'],
      quickWins: ['Name specific test tools in your experience bullets where you used them.'],
      longTermGoals: ['Own one accessibility improvement from audit to production and document the results.'],
    },
    projects: {
      suggestions: ['Cut checkout load time by 42% by caching pricing requests and removing duplicate API calls.', 'Describe one alert or failed-job workflow the dashboard replaced.'],
      recommendedProjects: ['Build an accessible checkout flow and publish before-and-after performance results.'],
      quickWins: ['Put the performance result at the start of the bullet.'],
    },
  },
  parsedInfo: { name: 'Riley Chen', email: '', phone: '', skillsFound: 9, projectsFound: 2, experienceFound: 2 },
  ragContext: {
    jdAnalysis: {
      jdMatchScore: 75,
      matchedKeywords: ['React', 'TypeScript', 'Performance'],
      missingKeywords: ['Accessibility'],
      topPriority: ['Add an example of accessible interface work if you have one.'],
      totalJDKeywords: 4,
    },
    hasPeerBenchmark: false,
    peerCount: 0,
  },
}
