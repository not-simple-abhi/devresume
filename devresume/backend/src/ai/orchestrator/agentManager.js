import { analyzeATS } from '../agents/atsAgent.js'
import { analyzeRecruiter } from '../agents/recruiterAgent.js'
import { analyzeGrammar } from '../agents/grammarAgent.js'
import { analyzeSkills } from '../agents/skillsAgent.js'
import { analyzeProjects } from '../agents/projectAgent.js'

export const orchestrate = async (resume, analysis, scores, ragContext = null) => {
  const redact = (text) => {
    for (const value of [resume.name, resume.email, resume.phone]) {
      if (value) text = text.replaceAll(value, '[redacted]')
    }
    return text
  }
  const source = {
    ocrPages: resume.ocrPages,
    summary: redact(resume.summary || '').slice(0, 1500),
    skills: resume.skills.slice(0, 60).map(redact),
    experience: resume.experience.slice(0, 12).map(entry => redact(entry).slice(0, 900)),
    projects: resume.projects.slice(0, 10).map(entry => redact(entry).slice(0, 900)),
    achievements: resume.achievements.slice(0, 15).map(entry => redact(entry).slice(0, 250)),
    fallbackText: (resume.headingsFound?.length ?? 0) < 2 ? redact(resume.rawText || '').slice(0, 3500) : '',
  }
  const [ats, recruiter, grammar, skills, projects] = await Promise.all([
    analyzeATS(source, analysis, scores, ragContext),
    analyzeRecruiter(source, analysis, scores, ragContext),
    analyzeGrammar(source, analysis, scores),
    analyzeSkills(source, analysis, scores, ragContext),
    analyzeProjects(source, analysis, scores, ragContext),
  ])
  return { ats, recruiter, grammar, skills, projects }
}
