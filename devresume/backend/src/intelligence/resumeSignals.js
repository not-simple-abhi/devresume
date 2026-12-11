const month = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const year = '(?:19|20)\\d{2}'
const date = `(?:${month}\\.?\\s+${year}|(?:0?[1-9]|1[0-2])[/.-]${year}|${year})`
export const DATE_RANGE = new RegExp(`\\b${date}\\s*(?:[-–—]|\\bto\\b)\\s*(?:${date}|present|current|ongoing|now)\\b`, 'iu')
export const DATE = new RegExp(`\\b(?:${DATE_RANGE.source}|${date})\\b`, 'iu')

export const ACTION_VERB = /^(?:[•◦▪·●✓✔*\-]\s*)?(?:achieved|administered|advised|analyzed|assessed|audited|automated|built|cared|closed|coached|collaborated|conducted|coordinated|created|delivered|designed|developed|directed|documented|drove|educated|established|evaluated|facilitated|grew|handled|implemented|improved|increased|launched|led|maintained|managed|mentored|negotiated|organized|oversaw|planned|prepared|presented|provided|published|reconciled|reduced|researched|resolved|reviewed|served|streamlined|supported|taught|trained|treated|wrote)\b/i
export const METRIC = /(?:[$€£₹]\s*\d|\b\d[\d,.]*\s*(?:%|\+|×|x\b)|\b\d[\d,.]*\s*(?:patients?|clients?|students?|customers?|people|users?|accounts?|cases?|employees|staff|projects?|teams?|units?|events?|hours?|days?|weeks?|months?|locations?|participants?|requests?|million|billion|thousand)\b)/i
