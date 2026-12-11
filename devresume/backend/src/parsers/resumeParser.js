import { DATE_RANGE, ACTION_VERB } from '../intelligence/resumeSignals.js'

const SECTION_ALIASES = {
  summary: ['summary', 'professional summary', 'career summary', 'profile', 'professional profile', 'personal profile', 'executive summary', 'objective', 'career objective', 'about', 'about me'],
  education: ['education', 'education and training', 'academic background', 'academic qualifications', 'academics', 'qualifications', 'degrees', 'training'],
  skills: ['skills', 'technical skills', 'key skills', 'professional skills', 'skills and expertise', 'skills and competencies', 'competencies', 'core competencies', 'core strengths', 'key competencies', 'professional competencies', 'areas of expertise', 'expertise', 'tools', 'technologies', 'tech stack', 'languages', 'other information'],
  experience: ['experience', 'work experience', 'professional experience', 'relevant experience', 'career experience', 'employment', 'employment history', 'career history', 'work history', 'professional history', 'relevant work', 'work and leadership experience', 'internship', 'internships', 'clinical experience', 'teaching experience', 'research experience', 'volunteering', 'volunteer experience', 'community involvement', 'leadership', 'leadership experience', 'positions of responsibility'],
  projects: ['project', 'projects', 'selected projects', 'key projects', 'personal projects', 'academic projects', 'side projects', 'portfolio', 'case studies', 'selected work', 'campaigns', 'publications', 'selected publications'],
  achievements: ['achievements', 'key achievements', 'academic achievements', 'accomplishments', 'awards', 'honors', 'honours', 'honors and awards', 'honours and awards', 'certifications', 'certificates', 'licenses', 'licences', 'licenses and certifications', 'certifications and licenses', 'certifications and licensure', 'licenses and credentials', 'professional development', 'recognition', 'activities'],
  other: ['interests', 'hobbies', 'references', 'additional information'],
}

const headings = new Map(Object.entries(SECTION_ALIASES).flatMap(([section, aliases]) =>
  aliases.map(alias => [alias, section])
))
const bullet = /^\s*(?:[•◦▪·■★♦❖▲▶►◆●▸✓✔]|[-*]\s)\s*/
const emailPattern = /[\w.%+\-]+@[a-z\d.\-]+\.[a-z]{2,}/i
const phonePattern = /(?:^|[^\p{L}\d])((?:\+\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,4})[ .-]?\d{2,5}[ .-]?\d{3,5})(?![\p{L}\d])/gu
const normalizeHeading = (line) => line.trim().toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ')

function splitSections(text) {
  const sections = { header: [], summary: [], skills: [], education: [], experience: [], projects: [], achievements: [], other: [] }
  const headingsFound = new Set()
  let current = 'header'
  for (const line of text.split('\n')) {
    const candidate = line.trim().replace(/^[#]+\s+/, '').replace(/^(?:\*\*|__)([^:|]+?)(?:\*\*|__)(?=[:|]|$)/, '$1')
    const heading = candidate.match(/^([^:|]+?)(?:\s*[:|]\s*(.*))?$/)
    const section = heading && headings.get(normalizeHeading(heading[1]))
    if (section) {
      current = section
      if (section !== 'other') headingsFound.add(section)
      sections[current].push('', heading[2] || '')
    } else {
      sections[current].push(line)
    }
  }
  return { sections, headingsFound: [...headingsFound] }
}

function extractPhone(text) {
  for (const [, value] of text.matchAll(phonePattern)) {
    if (DATE_RANGE.test(value)) continue
    const digits = value.replace(/\D/g, '')
    if (digits.length >= 10 && digits.length <= 15) return value
  }
  return ''
}

function extractName(lines) {
  for (const line of lines.filter(line => line.trim()).slice(0, 5)) {
    const candidate = line.trim().split(/\s{2,}|\s*[|•]\s*/)[0]
    if (/^\p{L}[\p{L}\p{M} .’'-]{1,59}$/u.test(candidate) &&
        !/^(?:resume|curriculum vitae|cv)$/i.test(candidate) &&
        !headings.has(normalizeHeading(candidate))) return candidate
  }
  return ''
}

function parseSkills(lines) {
  const skills = new Map()
  for (const line of lines) {
    const content = line.replace(bullet, '').replace(/(?:^|\s{2,}|[;|])[^:;|\n]{1,35}:\s*/g, ' | ')
    for (const value of content.split(/[,;|•◦▪·]/)) {
      const skill = value.trim()
      if (skill.length > 65 || !/\p{L}/u.test(skill)) continue
      const key = skill.toLowerCase()
      if (!skills.has(key)) skills.set(key, skill)
    }
  }
  return [...skills.values()]
}

function parseEntries(lines, { projects = false } = {}) {
  const entries = []
  let current = []
  let blank = false
  const flush = () => {
    if (current.length) entries.push(current.join('\n'))
    current = []
  }
  for (const [index, rawLine] of lines.entries()) {
    const line = rawLine.trim()
    if (!line) {
      blank = true
      continue
    }
    const isDetail = bullet.test(line) || ACTION_VERB.test(line)
    const hasDate = DATE_RANGE.test(line)
    const dateOnOwnLine = hasDate && DATE_RANGE.exec(line)[0] === line
    const followsDetails = current.some(item => bullet.test(item) || ACTION_VERB.test(item))
    const followedByDates = DATE_RANGE.test(lines[index + 1]?.trim() || '')
    const looksLikeTitle = line.length < 100 && !/[.!?]$/.test(line) && !/^\d/.test(line)
    if (!isDetail && !dateOnOwnLine && (
      ((hasDate || (followedByDates && looksLikeTitle)) && followsDetails) ||
      (hasDate && current.some(item => DATE_RANGE.test(item))) ||
      (blank && looksLikeTitle) ||
      (projects && followsDetails && looksLikeTitle)
    )) flush()
    current.push(line)
    blank = false
  }
  flush()
  return entries
}

export const parseResume = (rawText) => {
  const cleanText = rawText.normalize('NFKC').replace(/\r\n?/g, '\n').replace(/\t/g, '  ')
  const { sections, headingsFound } = splitSections(cleanText)
  const header = sections.header.join('\n')
  const firstDatedLine = sections.header.findIndex(line => DATE_RANGE.test(line))
  const priorLine = sections.header[firstDatedLine - 1]?.trim()
  const firstDateOnly = firstDatedLine >= 0 && DATE_RANGE.exec(sections.header[firstDatedLine].trim())?.[0] === sections.header[firstDatedLine].trim()
  const inferredExperience = firstDatedLine >= 0
    ? sections.header.slice(firstDateOnly && priorLine && !emailPattern.test(priorLine) ? firstDatedLine - 1 : firstDatedLine)
    : []

  return {
    name: extractName(sections.header),
    email: cleanText.match(emailPattern)?.[0] || '',
    phone: extractPhone(header) || extractPhone(cleanText),
    linkedin: cleanText.match(/linkedin\.com\/in\/[\w%-]+/i)?.[0] || '',
    github: cleanText.match(/github\.com\/[\w%-]+/i)?.[0] || '',
    portfolio: header.match(/https?:\/\/(?![^\s/]*(?:linkedin|github)\.com)[^\s|•]+/i)?.[0] || '',
    summary: sections.summary.join('\n').trim(),
    education: parseEntries(sections.education),
    skills: parseSkills(sections.skills),
    experience: parseEntries(sections.experience.length ? sections.experience : inferredExperience),
    projects: parseEntries(sections.projects, { projects: true }),
    achievements: sections.achievements.map(line => line.replace(bullet, '').trim()).filter(Boolean),
    headingsFound: headingsFound.filter(section => sections[section].some(line => line.trim())),
    rawText: cleanText,
  }
}
