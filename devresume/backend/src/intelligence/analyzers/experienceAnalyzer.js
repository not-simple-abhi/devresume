import { ACTION_VERB, DATE, METRIC } from '../resumeSignals.js'

export const analyzeExperience = (resume) => {
  const entries = resume.experience || []
  const deductions = []
  const checks = {
    hasEntries: entries.length > 0,
    hasMultiple: entries.length >= 2,
    hasDates: entries.some(entry => DATE.test(entry)),
    hasActionVerbs: entries.some(entry => entry.split('\n').some(line => ACTION_VERB.test(line))),
    hasMetrics: entries.some(entry => METRIC.test(entry)),
  }

  let earnedScore = 0
  if (checks.hasEntries) {
    earnedScore += 8
    if (checks.hasDates) earnedScore += 4
    else deductions.push({ reason: 'Include dates for your experience', points: -4 })
    if (checks.hasActionVerbs) earnedScore += 4
    else deductions.push({ reason: 'Describe what you did using clear action verbs', points: -4 })
    if (checks.hasMetrics) earnedScore += 4
    else deductions.push({ reason: 'Show the scope or results of your work with figures where available', points: -4 })
  } else if (!resume.projects?.length) {
    deductions.push({ reason: 'Show your contributions through experience, volunteer work, or selected work', points: -8 })
  }

  return { maxScore: 20, earnedScore, checks, entries, deductions }
}
