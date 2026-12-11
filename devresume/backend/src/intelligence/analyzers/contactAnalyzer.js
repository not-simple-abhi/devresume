export const analyzeContact = (resume) => {
  const checks = Object.fromEntries(
    ['email', 'phone', 'linkedin', 'github', 'portfolio'].map(key => [key, Boolean(resume[key]?.trim())])
  )
  const reachable = checks.email || checks.phone
  return {
    maxScore: 10,
    earnedScore: reachable ? 10 : 0,
    checks,
    deductions: reachable ? [] : [{ reason: 'Include a readable email address or phone number', points: -10 }],
  }
}
