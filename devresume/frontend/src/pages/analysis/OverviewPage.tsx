import { ArrowRight, Check, PencilLine } from 'lucide-react'
import { useAnalysis } from '@/hooks/useAnalysis'
import Card from '@/components/ui/Card'
import ProgressBar from '@/components/ui/ProgressBar'

export default function OverviewPage() {
  const { activeReport, setActiveTab } = useAnalysis()
  if (!activeReport) return null

  const { deterministicAnalysis: review, aiAnalysis, ragContext } = activeReport
  const { recruiter } = aiAnalysis
  const candidate = review.candidate?.name?.trim()
  const firstName = candidate?.split(/\s+/)[0]
  const jd = ragContext?.jdAnalysis

  return (
    <div className="overview space-y-6">
      <header className="page-heading review-heading">
        <h1>{firstName ? `${firstName}’s resume review` : 'Your resume review'}</h1>
        <p>{recruiter.summary}</p>
      </header>

      <div className="score-sheet">
        <div className="score-tile note-yellow">
          <span className="editorial-label">OVERALL SCORE</span>
          <p>{review.overall}<small> / 100</small></p>
        </div>
        <button className="score-tile note-mint" onClick={() => setActiveTab('ats')}>
          <span className="editorial-label">ATS CHECK <ArrowRight size={15} /></span>
          <p>{review.atsScore}<small> / 100</small></p>
        </button>
        {jd?.jdMatchScore != null && (
          <button className="score-tile note-pink" onClick={() => setActiveTab('rag')}>
            <span className="editorial-label">ROLE MATCH <ArrowRight size={15} /></span>
            <p>{jd.jdMatchScore}<small>%</small></p>
          </button>
        )}
      </div>

      {review.actionableSteps.length > 0 && (
        <Card className="review-edit-card">
          <h2><PencilLine size={23} /> Start with these edits</h2>
          <ol>
            {review.actionableSteps.map((step, i) => <li key={i}><span>{i + 1}</span> {step}</li>)}
          </ol>
        </Card>
      )}

      <div className="overview-details">
        {Object.keys(review.breakdown).length > 0 && (
          <Card>
            <h2>Score breakdown</h2>
            <div className="space-y-4 mt-4">
              {Object.entries(review.breakdown).map(([key, value]) => {
                const max = review.maxBreakdown[key] ?? 100
                if (max === 0) return null
                const label = key === 'atsFormat' ? 'Resume format' : key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').trim()
                return (
                  <div key={key}>
                    <div className="flex justify-between items-center gap-3 mb-2 text-sm">
                      <span className="capitalize">{label}</span><span className="font-mono-data">{value}/{max}</span>
                    </div>
                    <ProgressBar value={Math.round((value / max) * 100)} />
                  </div>
                )
              })}
            </div>
          </Card>
        )}
        {(recruiter.strengths.length > 0 || recruiter.weaknesses.length > 0) && (
          <Card className="space-y-4">
            {recruiter.strengths.length > 0 && (
              <section>
                <h2>What’s working</h2>
                <ul className="review-points">
                  {recruiter.strengths.map((point, i) => <li key={i}><Check size={17} /> {point}</li>)}
                </ul>
              </section>
            )}
            {recruiter.weaknesses.length > 0 && (
              <section>
                <h2>What needs work</h2>
                <ul className="review-points">
                  {recruiter.weaknesses.map((point, i) => <li key={i}><PencilLine size={16} /> {point}</li>)}
                </ul>
              </section>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}
