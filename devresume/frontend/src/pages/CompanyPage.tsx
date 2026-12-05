import { useState, type FormEvent } from 'react'
import {
  Building2, CheckCircle2, ArrowUpRight,
  ChevronDown, ChevronUp, AlertCircle, Compass, Zap, ShieldCheck
} from 'lucide-react'
import { useCompanyList, useAnalyzeBatch } from '@/hooks/useCompany'
import { SUPPORTED_COMPANIES, MAX_COMPANY_SELECT } from '@/lib/constants'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ResumeDropzone from '@/components/ui/ResumeDropzone'
import Button from '@/components/ui/Button'
import ProgressBar from '@/components/ui/ProgressBar'
import Badge from '@/components/ui/Badge'
import { cn } from '@/lib/utils'
import type { CompanyAnalysis, CompanySuggestion } from '@/types/company.types'

const TIER_COLORS: Record<string, string> = {
  FAANG: 'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200 dark:border-purple-800',
  'Top Tech': 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  'Finance Tech': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  'Indian Unicorn': 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  'Quant Finance': 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  SaaS: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
}

function CompanyCard({ result, rank }: { result: CompanyAnalysis; rank: number }) {
  const [expanded, setExpanded] = useState(false)
  const score = result.readiness_score ?? 0
  const isBest = rank === 0

  const scoreColor =
    score >= 70 ? 'text-emerald-600 dark:text-emerald-400'
    : score >= 50 ? 'text-amber-600 dark:text-amber-400'
    : 'text-red-500 dark:text-red-400'

  const barColor =
    score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444'

  const summaryText = result.verdict || result.fit_summary || ''
  const tier = result.tier || 'Tech'

  const hasExtraDetails =
    (result.gaps && result.gaps.length > 0) ||
    (result.suggestions && result.suggestions.length > 0) ||
    (result.resume_improvements && result.resume_improvements.length > 0)

  return (
    <Card
      className={cn(
        'relative animate-fade-scale flex flex-col justify-between',
        isBest && 'border-blue-400 dark:border-blue-600 ring-2 ring-blue-400/20 dark:ring-blue-600/30 shadow-lg'
      )}
    >
      <div>
        {/* Header Badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={cn('text-[10px] px-2 py-0.5 rounded-full font-bold border', TIER_COLORS[tier] || 'bg-gray-100 text-gray-700')}>
              {tier}
            </span>
            {result.is_ready && (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                <ShieldCheck size={11} /> Interview Ready
              </span>
            )}
          </div>
          {isBest && (
            <Badge variant="primary" size="sm">#1 Match</Badge>
          )}
        </div>

        {/* Company Icon & Name */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-blue-50/70 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 flex items-center justify-center shrink-0">
            <Building2 size={20} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-gray-900 dark:text-gray-100 truncate">{result.company}</p>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 font-medium">Rank {rank + 1} of your shortlist</p>
          </div>
        </div>

        {/* Score & Progress */}
        <div className="flex items-end justify-between mb-2">
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Company Hiring Bar Fit</span>
          <span className={cn('text-2xl font-black font-mono-data', scoreColor)}>
            {score}<span className="text-sm font-normal text-gray-400 dark:text-gray-500">%</span>
          </span>
        </div>
        <ProgressBar value={score} color={barColor} className="mb-4" />

        {/* Verdict */}
        {summaryText && (
          <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed mb-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl p-3 border border-gray-100 dark:border-gray-800">
            {summaryText}
          </p>
        )}

        {/* Culture Fit Notes (from Company-RAG knowledge base) */}
        {result.culture_fit_notes && (
          <div className="mb-4 rounded-xl p-3 bg-purple-50/60 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/50">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Compass size={13} className="text-purple-600 dark:text-purple-400 shrink-0" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                Engineering culture and hiring expectations
              </span>
            </div>
            <p className="text-xs text-purple-900 dark:text-purple-200/90 leading-relaxed">
              {result.culture_fit_notes}
            </p>
          </div>
        )}

        {/* Matching Skills */}
        {result.matching_skills && result.matching_skills.length > 0 && (
          <div className="mb-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400 mb-1.5 flex items-center gap-1">
              <CheckCircle2 size={11} className="text-emerald-500" /> Matching Stack ({result.matching_skills.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {result.matching_skills.slice(0, 6).map((s) => (
                <span key={s} className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Missing Skills */}
        {result.missing_skills && result.missing_skills.length > 0 && (
          <div className="mb-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-red-600 dark:text-red-400 mb-1.5 flex items-center gap-1">
              <AlertCircle size={11} className="text-red-500" /> Missing Requirements ({result.missing_skills.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {result.missing_skills.slice(0, 6).map((s) => (
                <span key={s} className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Expandable Extra Details (Gaps, Suggestions, Improvements) */}
        {hasExtraDetails && expanded && (
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3 animate-fade-in text-xs">
            {/* Specific Gaps */}
            {result.gaps && result.gaps.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                  Specific Gaps
                </p>
                <ul className="space-y-1">
                  {result.gaps.map((g, i) => (
                    <li key={i} className="text-gray-600 dark:text-gray-400 flex items-start gap-1.5">
                      <span className="text-amber-500 shrink-0 font-bold">•</span>
                      <span>{g}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Suggestions */}
            {result.suggestions && result.suggestions.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                  Targeted Suggestions
                </p>
                <div className="space-y-1.5">
                  {result.suggestions.map((s, i) => {
                    const isObj = typeof s === 'object' && s !== null
                    const area = isObj ? (s as CompanySuggestion).area : null
                    const action = isObj ? (s as CompanySuggestion).action : String(s)
                    const priority = isObj ? (s as CompanySuggestion).priority : null

                    return (
                      <div key={i} className="bg-gray-50 dark:bg-gray-900 rounded-lg p-2 border border-gray-100 dark:border-gray-800">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          {area && <span className="font-bold text-[10px] text-blue-600 dark:text-blue-400">{area}:</span>}
                          {priority && (
                            <span className={cn('text-[9px] px-1 py-0.2 rounded font-bold uppercase',
                              priority === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400' : 'bg-gray-200 text-gray-700'
                            )}>
                              {priority}
                            </span>
                          )}
                        </div>
                        <p className="text-gray-700 dark:text-gray-300 leading-snug">{action}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Resume improvements */}
            {result.resume_improvements && result.resume_improvements.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1 flex items-center gap-1">
                  <Zap size={11} /> Target Resume Tweaks
                </p>
                <ul className="space-y-1">
                  {result.resume_improvements.map((imp, i) => (
                    <li key={i} className="text-gray-600 dark:text-gray-400 flex items-start gap-1.5">
                      <span className="text-blue-500 shrink-0 font-bold">›</span>
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Accordion Toggle */}
      {hasExtraDetails && (
        <button
          onClick={() => setExpanded(e => !e)}
          className="mt-3 pt-2 w-full flex items-center justify-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors border-t border-gray-100 dark:border-gray-800/60"
        >
          {expanded ? (
            <>Less details <ChevronUp size={13} /></>
          ) : (
            <>View actionable advice & tweaks <ChevronDown size={13} /></>
          )}
        </button>
      )}
    </Card>
  )
}

export default function CompanyPage() {
  const { data: serverCompanies } = useCompanyList()
  const companies = serverCompanies?.length ? serverCompanies : SUPPORTED_COMPANIES
  const analysis = useAnalyzeBatch()
  const [file, setFile] = useState<File | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState('')
  const results = analysis.data?.results ?? []

  const toggleCompany = (name: string) => {
    setSelected((previous) => {
      if (previous.includes(name)) return previous.filter((company) => company !== name)
      return previous.length < MAX_COMPANY_SELECT ? [...previous, name] : previous
    })
  }

  const handleAnalyze = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!file || !selected.length || analysis.isPending) return
    setError('')
    analysis.mutate({ file, companies: selected })
  }

  return (
    <section className="site-width work-page">
      <header className="page-heading">
        <div className="editorial-label"><span className="label-rule" /> COMPANY FIT</div>
        <h1>Find your fit.</h1>
        <p>See how your skills and projects line up with the engineering teams you want to join.</p>
      </header>
      <div className="work-grid company-grid">
        <form className="company-controls" onSubmit={handleAnalyze} aria-busy={analysis.isPending}>
          <Card>
            <h2>Your resume</h2>
            <ResumeDropzone file={file} onChange={(next) => { setFile(next); setError('') }} onError={setError} disabled={analysis.isPending} />
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2>Target companies</h2>
              <span className="text-sm font-mono-data text-[var(--text-secondary)]">{selected.length}/{MAX_COMPANY_SELECT}</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">Pick up to {MAX_COMPANY_SELECT} to compare.</p>
            <div className="flex flex-wrap gap-2">
              {companies.map((company) => {
                const isSelected = selected.includes(company)
                return (
                  <button
                    key={company}
                    type="button"
                    className="company-chip"
                    aria-pressed={isSelected}
                    disabled={analysis.isPending || (!isSelected && selected.length >= MAX_COMPANY_SELECT)}
                    onClick={() => toggleCompany(company)}
                  >
                    {company}
                  </button>
                )
              })}
            </div>
          </Card>
          {error && <p className="form-error" role="alert">{error}</p>}
          <Button type="submit" size="lg" loading={analysis.isPending} disabled={!file || !selected.length} icon={<ArrowUpRight size={17} />}>
            {analysis.isPending ? 'Checking your fit…' : 'Check company fit'}
          </Button>
        </form>

        <div className="company-results">
          {analysis.isPending ? (
            <div role="status"><EmptyState title="Reviewing your shortlist" description="Comparing your resume with the teams you chose." icon={<Building2 size={21} />} /></div>
          ) : analysis.isError ? (
            <p className="form-error" role="alert">Couldn’t finish the comparison. Try again in a moment.</p>
          ) : results.length > 0 ? (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Your company fit results</h2>
              <div className="grid gap-4 xl:grid-cols-2">
                {results.map((result, index) => <CompanyCard key={result.company} result={result} rank={index} />)}
              </div>
            </div>
          ) : analysis.isSuccess ? (
            <EmptyState title="No company results returned" description="Try reviewing your shortlist again." />
          ) : (
            <div className="draft-note note-mint">
              <Building2 size={30} strokeWidth={1.6} aria-hidden="true" />
              <h2>What fits? What’s missing?</h2>
              <p>Your results will show which skills carry over and what to highlight for each company.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
