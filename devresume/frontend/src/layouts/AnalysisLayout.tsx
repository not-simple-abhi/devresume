import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Braces, FileText, Moon, Sun } from 'lucide-react'
import AnalysisSidebar from '@/components/layout/AnalysisSidebar'
import BottomTabBar from '@/components/layout/BottomTabBar'
import EmptyState from '@/components/ui/EmptyState'
import { useAnalysis } from '@/hooks/useAnalysis'
import { useAuthStore } from '@/store/auth.store'
import { useThemeStore } from '@/store/theme.store'

export default function AnalysisLayout({ children }: { children: React.ReactNode }) {
  const { activeFileName, activeReport, activeTab, isSample } = useAnalysis()
  const { isAuthenticated } = useAuthStore()
  const { isDark, toggle } = useThemeStore()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [activeTab, isSample])

  return (
    <div className="site-shell review-shell">
      <header className="site-header">
        <div className="site-width site-nav">
          <Link className="brand" to="/"><span className="brand-mark"><Braces size={19} strokeWidth={2.5} /></span>DevResume</Link>
          <div className="nav-actions">
            {isAuthenticated && <Link className="nav-link review-drafts-link" to="/dashboard">My drafts</Link>}
            <button className="icon-button" aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>{isDark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <Link className="ink-button ink-button-small" to="/analyze">New review <ArrowUpRight size={16} /></Link>
          </div>
        </div>
      </header>
      {activeReport ? (
        <div className="site-width review-frame">
          <div className="review-file">
            <span><FileText size={16} aria-hidden="true" /> {activeFileName ?? 'Resume'}</span>
            {isSample && <span className="sample-tag">SAMPLE REVIEW</span>}
          </div>
          <div className="review-grid">
            <AnalysisSidebar />
            <main className="review-content">{children}</main>
          </div>
          <BottomTabBar />
        </div>
      ) : (
        <main className="site-width work-page">
          <EmptyState title="No review open" description="Upload a resume or explore a completed sample review." action={<Link className="ink-button" to="/analysis?sample">See a sample <ArrowUpRight size={16} /></Link>} />
        </main>
      )}
    </div>
  )
}
