import { analysisTabs, useAnalysis } from '@/hooks/useAnalysis'

export default function BottomTabBar() {
  const { activeTab, setActiveTab, activeReport } = useAnalysis()
  const context = activeReport?.ragContext
  const showRoleMatch = context?.jdAnalysis || context?.hasPeerBenchmark

  return (
    <nav className="review-mobile-nav" aria-label="Review sections">
      {analysisTabs.filter(({ id }) => id !== 'rag' || showRoleMatch).map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" aria-current={activeTab === id ? 'page' : undefined} onClick={() => setActiveTab(id)}>
          <Icon size={17} aria-hidden="true" /> <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
