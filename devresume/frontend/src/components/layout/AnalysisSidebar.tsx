import { analysisTabs, useAnalysis } from '@/hooks/useAnalysis'

export default function AnalysisSidebar() {
  const { activeTab, setActiveTab, activeReport } = useAnalysis()
  const context = activeReport?.ragContext
  const showRoleMatch = context?.jdAnalysis || context?.hasPeerBenchmark

  return (
    <aside className="review-sidebar">
      <p className="editorial-label">REVIEW SECTIONS</p>
      <nav aria-label="Review sections">
        {analysisTabs.filter(({ id }) => id !== 'rag' || showRoleMatch).map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-current={activeTab === id ? 'page' : undefined} onClick={() => setActiveTab(id)}>
            <Icon size={17} aria-hidden="true" /> {label}
          </button>
        ))}
      </nav>
    </aside>
  )
}
