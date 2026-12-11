export const SCORING_VERSION = 2

export const SCORING_CONFIG = {
  contact: 'Contact Information',
  education: 'Education',
  skills: 'Skills',
  projects: 'Selected Work',
  experience: 'Experience',
  atsFormat: 'Resume Format',
}

export const getScoreLabel = (score) => {
  if (score >= 85) return 'Excellent'
  if (score >= 70) return 'Good'
  if (score >= 50) return 'Average'
  return 'Needs Work'
}
