import { CheckCircle2, AlertCircle, PencilLine } from 'lucide-react'
import { useAnalysis } from '@/hooks/useAnalysis'
import ScoreRing from '@/components/ui/ScoreRing'
import Card from '@/components/ui/Card'
import ProgressBar from '@/components/ui/ProgressBar'
import Badge from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'

export default function ATSPage() {
  const { activeReport, setActiveTab } = useAnalysis()

  if (!activeReport) {
    return <EmptyState title="No analysis loaded" description="Upload a resume to see ATS analysis." />
  }

  const { deterministicAnalysis: det, aiAnalysis } = activeReport
  const { atsScore, intelligence } = det
  const { ats } = aiAnalysis

  const matched = intelligence.matchedKeywords
  const missing = intelligence.missingKeywords
  return (
    <div className="space-y-5">
      <header className="page-heading review-heading">
        <h1>ATS check</h1>
        <p>See which formatting signals the reviewer could read from your resume.</p>
      </header>

      {/* 3-col grid */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Ring + Coverage */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="flex flex-col items-center py-8 gap-4">
            <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200 w-full text-center">ATS Parsability</h3>
            <ScoreRing score={atsScore} size="lg" />
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center leading-relaxed px-2">
              {ats.scoreExplanation || 'This score reflects how easily the resume could be parsed.'}
            </p>
          </Card>

          {intelligence.keywordCoverage !== null && <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200">Keyword Coverage</h3>
              <span className="text-sm font-mono-data font-bold text-blue-600 dark:text-blue-400">
                {matched.length} / {matched.length + missing.length}
              </span>
            </div>
            <ProgressBar value={intelligence.keywordCoverage} className="mb-3" />
          </Card>}
        </div>

        {det.scoringVersion ? (
          <Card className="lg:col-span-2 space-y-3">
            <h3 className="text-base font-semibold">Detected sections</h3>
            {intelligence.sectionsFound?.length ? (
              <div className="flex flex-wrap gap-2">
                {intelligence.sectionsFound.map(section => (
                  <Badge key={section} className="capitalize" variant="gray" size="sm">{section}</Badge>
                ))}
              </div>
            ) : <p className="text-sm text-gray-500">The reviewer could not identify section headings in the extracted text.</p>}
            {!!intelligence.extraction?.ocrPages && (
              <p className="text-sm text-gray-500">The reviewer used image recognition to read {intelligence.extraction.ocrPages} {intelligence.extraction.ocrPages === 1 ? 'page' : 'pages'}.</p>
            )}
            {!!intelligence.extraction?.unreadablePages && (
              <p className="text-sm text-gray-500">Image recognition recovered little or no text from {intelligence.extraction.unreadablePages} {intelligence.extraction.unreadablePages === 1 ? 'page' : 'pages'}.</p>
            )}
            <button type="button" className="text-link" onClick={() => setActiveTab('rag')}>View job description match</button>
          </Card>
        ) : <>
        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-blue-500 dark:text-blue-400" />
              <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200">Matched Keywords</h3>
            </div>
            <Badge variant="gray" size="sm">{matched.length} found</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {matched.slice(0, 20).map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center px-2.5 py-1 text-sm font-medium bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:border-blue-200 dark:hover:border-blue-700 transition-colors"
              >
                {kw}
              </span>
            ))}
            {matched.length > 20 && (
              <span className="text-sm font-medium text-gray-400 dark:text-gray-500 self-center">
                +{matched.length - 20} more
              </span>
            )}
          </div>
        </Card>

        {/* Missing Keywords */}
        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle size={15} className="text-red-400" />
              <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200">Missing Keywords</h3>
            </div>
            <Badge variant="red" size="sm">{missing.length} critical</Badge>
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {missing.slice(0, 12).map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center px-2.5 py-1 text-sm font-medium bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-950 transition-colors"
              >
                {kw}
              </span>
            ))}
          </div>
        </Card>
        </>}
      </div>

      {/* AI Explanation */}
      <Card className="border-blue-100 dark:border-blue-900">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 flex items-center justify-center shrink-0">
            <PencilLine size={16} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Formatting and keyword notes</h3>
            </div>

            {ats.issues.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-4 mb-5">
                {ats.issues.slice(0, 4).map((issue, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <span className="text-gray-300 dark:text-gray-600 font-bold shrink-0 mt-0.5">❝</span>
                    <p className="leading-relaxed">{issue}</p>
                  </div>
                ))}
              </div>
            )}

            {ats.keywordRecommendations.length > 0 && (
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                  Keyword Recommendations
                </p>
                <div className="flex flex-wrap gap-2">
                  {ats.keywordRecommendations.slice(0, 8).map((rec, i) => (
                    <Badge key={i} variant="default" size="sm">{rec}</Badge>
                  ))}
                </div>
              </div>
            )}

            {ats.formattingRecommendations.length > 0 && (
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                  Formatting Recommendations
                </p>
                <ul className="space-y-2">
                  {ats.formattingRecommendations.slice(0, 4).map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 shrink-0" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}

          </div>
        </div>
      </Card>
    </div>
  )
}
