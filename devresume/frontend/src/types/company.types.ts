export interface CompanySuggestion {
  area: string
  action: string
  priority?: 'high' | 'medium' | 'low'
}

export interface CompanyAnalysis {
  company: string
  tier?: string
  readiness_score: number
  is_ready?: boolean
  verdict?: string
  fit_summary?: string
  matching_skills?: string[]
  missing_skills?: string[]
  gaps?: string[]
  suggestions?: (string | CompanySuggestion)[]
  resume_improvements?: string[]
  culture_fit_notes?: string
  recommendations?: string[]
  error?: string
}

export interface CompanyBatchResult {
  results: CompanyAnalysis[]
  total: number
}
