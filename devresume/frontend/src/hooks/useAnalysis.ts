import { useSearchParams } from 'react-router-dom'
import { BookOpen, Braces, ListChecks, PencilLine, ScanText, Target } from 'lucide-react'
import { sampleReview } from '@/lib/sampleReview'
import { useReviewStore } from '@/store/review.store'

type AnalysisTab = ReturnType<typeof useReviewStore.getState>['activeTab']

export const analysisTabs = [
  { id: 'overview', label: 'Overview', icon: BookOpen },
  { id: 'ats', label: 'ATS check', icon: ScanText },
  { id: 'skills', label: 'Skills', icon: ListChecks },
  { id: 'projects', label: 'Projects', icon: Braces },
  { id: 'insights', label: 'Writing', icon: PencilLine },
  { id: 'rag', label: 'Role match', icon: Target },
] as const

export function useAnalysis() {
  const [params, setParams] = useSearchParams()
  const review = useReviewStore()
  const isSample = params.has('sample')

  if (!isSample) return { ...review, isSample }

  const activeTab = analysisTabs.find(({ id }) => id === params.get('tab'))?.id ?? 'overview'

  return {
    ...review,
    isSample,
    activeTab,
    activeFileName: 'Riley-Chen.pdf',
    activeReport: sampleReview,
    setActiveTab: (tab: AnalysisTab) => setParams({ sample: '', tab }, { replace: true }),
  }
}
