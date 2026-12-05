import AnalysisLayout from '@/layouts/AnalysisLayout'
import { useAnalysis } from '@/hooks/useAnalysis'
import OverviewPage  from './OverviewPage'
import ATSPage       from './ATSPage'
import SkillsPage    from './SkillsPage'
import ProjectsPage  from './ProjectsPage'
import InsightsPage  from './InsightsPage'
import RAGPage       from './RAGPage'

export default function AnalysisShell() {
  const { activeTab } = useAnalysis()

  return (
    <AnalysisLayout>
      <div key={activeTab} className="animate-fade-in">
        {activeTab === 'overview'  && <OverviewPage />}
        {activeTab === 'ats'       && <ATSPage />}
        {activeTab === 'skills'    && <SkillsPage />}
        {activeTab === 'projects'  && <ProjectsPage />}
        {activeTab === 'insights'  && <InsightsPage />}
        {activeTab === 'rag'       && <RAGPage />}
      </div>
    </AnalysisLayout>
  )
}
