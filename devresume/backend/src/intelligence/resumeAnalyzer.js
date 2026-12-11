import { analyzeContact }    from './analyzers/contactAnalyzer.js'
import { analyzeEducation }  from './analyzers/educationAnalyzer.js'
import { analyzeSkills }     from './analyzers/skillsAnalyzer.js'
import { analyzeProjects }   from './analyzers/projectAnalyzer.js'
import { analyzeExperience } from './analyzers/experienceAnalyzer.js'
import { analyzeKeywords }   from './analyzers/keywordAnalyzer.js'
import { analyzeATSFormat }  from './analyzers/atsFormatAnalyzer.js'

export const analyzeResume = (resume, { includeCatalog = true } = {}) => {

  const contact    = analyzeContact(resume)
  const education  = analyzeEducation(resume)
  const skills     = analyzeSkills(resume)
  const projects   = analyzeProjects(resume)
  const experience = analyzeExperience(resume)
  const keywords   = includeCatalog ? analyzeKeywords(resume) : null
  const atsFormat  = analyzeATSFormat(resume)

  return {
    candidateName:  resume.name  || 'Unknown',
    candidateEmail: resume.email || '',
    contact,
    education,
    skills,
    projects,
    experience,
    keywords,
    atsFormat,
    summary: {
      totalSkills:      skills.totalSkills || 0,
      totalProjects:    projects.projects?.length || 0,
      totalExperience:  experience.entries?.length || 0,
      detectedDomain:   keywords?.detectedDomain || 'general',
      secondaryDomain:  keywords?.secondaryDomain ?? null,
      keywordCoverage:  keywords?.coveragePercent ?? null,
    },
  }
}
