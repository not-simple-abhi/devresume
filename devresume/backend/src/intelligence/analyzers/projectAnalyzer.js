import { ACTION_VERB, METRIC } from '../resumeSignals.js'

function analyzeProject(text, index) {
  const [title, ...details] = text.split('\n')
  const checks = {
    hasDescription: details.join(' ').trim().length >= 20,
    usesActionVerb: details.some(line => ACTION_VERB.test(line)),
    usesMetrics: METRIC.test(text),
    hasGitHub: /\bgithub\.com\//i.test(text),
    hasLiveLink: /https?:\/\/(?!github\.com\/)/i.test(text),
  }
  const issues = []
  if (!checks.hasDescription) issues.push('Describe the work and your contribution')
  if (!checks.usesActionVerb) issues.push('Use clear action verbs to describe your contribution')
  if (!checks.usesMetrics) issues.push('Include the outcome or scope if you can quantify it')
  const score = 2 + 4 * Number(checks.hasDescription) + 2 * Number(checks.usesActionVerb) + 2 * Number(checks.usesMetrics)
  return { index: index + 1, title, score, maxScore: 10, checks, issues }
}

export const analyzeProjects = (resume) => {
  const projects = (resume.projects || []).map(analyzeProject)
  const checks = {
    hasProjects: projects.length > 0,
    hasMultiple: projects.length > 1,
    hasActionVerbs: projects.some(project => project.checks.usesActionVerb),
    hasMetrics: projects.some(project => project.checks.usesMetrics),
    hasGitHub: projects.some(project => project.checks.hasGitHub),
    hasLiveLinks: projects.some(project => project.checks.hasLiveLink),
  }
  const earnedScore = projects.length
    ? projects.reduce((sum, project) => sum + project.score, 0) / projects.length
    : 0
  const deductions = projects.flatMap(project => project.issues.map(reason => ({
    reason: `${project.title}: ${reason}`, points: -2,
  })))
  return { maxScore: 10, earnedScore, checks, projects, deductions }
}
