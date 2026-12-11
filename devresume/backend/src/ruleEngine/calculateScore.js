import { SCORING_CONFIG, SCORING_VERSION, getScoreLabel } from './scoringConfig.js'
import { normalize, clamp, round } from './scoreUtils.js'

export const calculateScore = (analysis) => {
  const hasProjects = analysis.projects.checks.hasProjects
  const hasExperience = analysis.experience.checks.hasEntries
  const hasEducation = analysis.education.checks.hasEntries
  const workWeight = hasEducation ? 45 : 55
  const projectWeight = hasProjects ? (hasExperience ? 15 : workWeight) : 0
  const maxBreakdown = {
    contact: 10,
    education: hasEducation ? 10 : 0,
    skills: 20,
    projects: projectWeight,
    experience: workWeight - projectWeight,
    atsFormat: 15,
  }
  const breakdown = Object.fromEntries(Object.entries(maxBreakdown).map(([key, weight]) => [
    key, round(clamp(normalize(analysis[key].earnedScore, analysis[key].maxScore, weight), 0, weight)),
  ]))
  const overall = clamp(Object.values(breakdown).reduce((sum, score) => sum + score, 0))
  const atsScore = round(
    normalize(analysis.atsFormat.earnedScore, analysis.atsFormat.maxScore, 80) +
    normalize(analysis.contact.earnedScore, analysis.contact.maxScore, 20)
  )

  const topDeductions = Object.entries(maxBreakdown)
    .filter(([, weight]) => weight > 0)
    .flatMap(([key, weight]) => analysis[key].deductions.map(deduction => ({
      ...deduction,
      points: normalize(deduction.points, analysis[key].maxScore, weight),
    })))
    .sort((a, b) => a.points - b.points)
    .slice(0, 8)

  return {
    version: SCORING_VERSION,
    overall,
    atsScore,
    label: getScoreLabel(overall),
    breakdown,
    sectionLabels: SCORING_CONFIG,
    topDeductions,
    maxBreakdown,
  }
}
