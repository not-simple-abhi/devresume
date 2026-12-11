import { Link } from 'react-router-dom'
import { useState } from 'react'
import { GitCompare, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useHistory } from '@/hooks/useReview'
import { useCompare } from '@/hooks/useCompare'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import ScoreRing from '@/components/ui/ScoreRing'
import ProgressBar from '@/components/ui/ProgressBar'
import EmptyState from '@/components/ui/EmptyState'
import { formatDate, cn } from '@/lib/utils'
import type { CompareResult } from '@/types/review.types'

function DeltaBadge({ value }: { value: number }) {
  if (value > 0) return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-full px-2 py-0.5">
      <TrendingUp size={11} /> +{value}
    </span>
  )
  if (value < 0) return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-full px-2 py-0.5">
      <TrendingDown size={11} /> {value}
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-2 py-0.5">
      <Minus size={11} /> 0
    </span>
  )
}

function CompareResultView({ result }: { result: CompareResult }) {
  const r1Stronger = result.differences !== null && result.review1.overallScore > result.review2.overallScore
  const r2Stronger = result.differences !== null && result.review2.overallScore > result.review1.overallScore

  const breakdown1 = result.review1.detailedScores ?? {}
  const breakdown2 = result.review2.detailedScores ?? {}
  const { scoreWeights: weights1 } = result.review1
  const { scoreWeights: weights2 } = result.review2
  const allKeys = [...new Set([...Object.keys(breakdown1), ...Object.keys(breakdown2)])]
    .filter(key => weights1?.[key] !== 0 || weights2?.[key] !== 0)

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Recommendation */}
      <div className="bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-xl p-4 text-center">
        <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">{result.recommendation}</p>
      </div>

      {/* Side-by-side score cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[result.review1, result.review2].map((r, i) => {
          const isWinner = i === 0 ? r1Stronger : r2Stronger
          return (
            <Card
              key={r.id}
              className={cn(isWinner && 'border-blue-300 dark:border-blue-700 ring-1 ring-blue-200 dark:ring-blue-800')}
            >
              {isWinner && (
                <div className="text-[9px] font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
                  ✦ Stronger version
                </div>
              )}
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 truncate mb-1">{r.resumeName}</p>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 mb-4">{formatDate(r.date)}</p>
              <div className="flex justify-center mb-4">
                <ScoreRing score={r.overallScore} size="md" />
              </div>
              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                <span>ATS Score</span>
                <span className="font-semibold font-mono-data text-gray-800 dark:text-gray-200">{r.atsScore}%</span>
              </div>
            </Card>
          )
        })}
      </div>

      {result.differences && <Card>
        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4 pb-3 border-b border-gray-50 dark:border-gray-800">
          Score Differences
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">Overall Score</span>
            <DeltaBadge value={result.differences.overallScore} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">ATS Score</span>
            <DeltaBadge value={result.differences.atsScore} />
          </div>
        </div>
      </Card>}

      {/* Breakdown comparison */}
      {result.differences && allKeys.length > 0 && (
        <Card>
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4 pb-3 border-b border-gray-50 dark:border-gray-800">
            Breakdown Comparison
          </h3>
          <div className="space-y-4">
            {allKeys.map((key) => {
              const max1 = weights1?.[key] ?? 100
              const max2 = weights2?.[key] ?? 100
              const v1 = max1 > 0 ? Math.round(100 * (breakdown1[key] ?? 0) / max1) : null
              const v2 = max2 > 0 ? Math.round(100 * (breakdown2[key] ?? 0) / max2) : null
              const label = key.replace(/([A-Z])/g, ' $1').replace(/\b\w/g, c => c.toUpperCase()).trim()
              return (
                <div key={key}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs text-gray-600 dark:text-gray-400">{label}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono-data font-semibold text-gray-700 dark:text-gray-300 w-8 text-right">{v1 === null ? '—' : `${v1}%`}</span>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500">vs</span>
                      <span className="text-xs font-mono-data font-semibold text-gray-700 dark:text-gray-300 w-8">{v2 === null ? '—' : `${v2}%`}</span>
                      {v1 !== null && v2 !== null && <DeltaBadge value={v2 - v1} />}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>{v1 !== null && <ProgressBar value={v1} max={100} color="#2563eb" height="sm" />}</div>
                    <div>{v2 !== null && <ProgressBar value={v2} max={100} color="#3b82f6" height="sm" />}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}

export default function ComparePage() {
  const { data: reviews = [], isLoading, isError, refetch } = useHistory()
  const compareMutation = useCompare()
  const [id1, setId1] = useState('')
  const [id2, setId2] = useState('')

  const canCompare = id1 && id2 && id1 !== id2

  const handleCompare = () => {
    if (!canCompare) return
    compareMutation.mutate({ id1, id2 })
  }

  const selectClass =
    'w-full px-3 py-2 text-sm border rounded-lg outline-none transition-colors ' +
    'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 ' +
    'border-gray-200 dark:border-gray-700 focus:border-blue-400 dark:focus:border-blue-500'

  return (
    <section className="site-width work-page">
      <header className="page-heading">
        <div className="editorial-label"><span className="label-rule" /> VERSION HISTORY</div>
        <h1>Compare drafts.</h1>
        <p>Put two saved reviews side by side to see what changed.</p>
      </header>

      {isError ? (
        <EmptyState title="Couldn’t load your drafts" action={<Button onClick={() => refetch()}>Try again</Button>} />
      ) : isLoading ? (
        <p role="status">Loading your drafts…</p>
      ) : reviews.length < 2 ? (
        <EmptyState
          title="Two drafts make a comparison"
          description="Review another version of your resume to see your progress."
          action={<Link className="ink-button" to="/analyze">Review another draft</Link>}
        />
      ) : (
        <>
          {/* Selector */}
          <Card className="mb-5">
            <div className="grid sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="draft-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">First draft</label>
                <select id="draft-1" value={id1} onChange={(e) => setId1(e.target.value)} className={selectClass}>
                  <option value="">Select a review…</option>
                  {reviews.map((r) => (
                    <option key={r.id} value={r.id} disabled={r.id === id2}>
                      {r.resumeName} — {formatDate(r.createdAt)} ({r.overallScore}/100)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="draft-2" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Second draft</label>
                <select id="draft-2" value={id2} onChange={(e) => setId2(e.target.value)} className={selectClass}>
                  <option value="">Select a review…</option>
                  {reviews.map((r) => (
                    <option key={r.id} value={r.id} disabled={r.id === id1}>
                      {r.resumeName} — {formatDate(r.createdAt)} ({r.overallScore}/100)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {id1 === id2 && id1 !== '' && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mb-3">Select two different reviews to compare.</p>
            )}

            <Button onClick={handleCompare} loading={compareMutation.isPending} disabled={!canCompare} icon={<GitCompare size={13} />}>
              Compare
            </Button>
          </Card>

          {/* Error */}
          {compareMutation.isError && (
            <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 text-sm text-red-600 dark:text-red-400 mb-5">
              Comparison failed. Please try again.
            </div>
          )}

          {/* Result */}
          {compareMutation.data && <CompareResultView result={compareMutation.data} />}
        </>
      )}
    </section>
  )
}
