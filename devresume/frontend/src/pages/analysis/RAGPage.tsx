import {
  Target, Users, CheckCircle2, XCircle, Zap, ArrowRight, DatabaseZap,
  TrendingUp, ArrowUpRight
} from 'lucide-react'
import { useAnalysis } from '@/hooks/useAnalysis'
import Card from '@/components/ui/Card'
import ProgressBar from '@/components/ui/ProgressBar'

export default function RAGPage() {
  const { activeReport, setActiveTab } = useAnalysis()
  const rag = activeReport?.ragContext

  if (!rag?.jdAnalysis && !rag?.hasPeerBenchmark) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center mx-auto mb-4 border border-blue-200 dark:border-blue-800">
          <DatabaseZap size={30} className="text-blue-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No role comparison in this review</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-6 leading-relaxed">
          Add a job description to see how your experience matches a specific role.
        </p>
        <a
          href="/analyze"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm"
        >
          Analyze with a Job Description <ArrowRight size={14} />
        </a>
      </div>
    )
  }

  const jd = rag.jdAnalysis
  const hasPeers = rag.hasPeerBenchmark
  const peerData = rag.peerBenchmark
  const det = activeReport?.deterministicAnalysis

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-8">
      <header className="page-heading review-heading">
        <h1>Role match</h1>
        <p>See where your experience lines up with the job description and how it compares with similar profiles when available.</p>
      </header>

      <div className="score-sheet">
        {jd?.jdMatchScore != null && <div className="score-tile note-pink"><span className="editorial-label">POSTING PHRASES FOUND</span><p>{jd.jdMatchScore}<small>%</small></p></div>}
        {hasPeers && <div className="score-tile note-mint"><span className="editorial-label">PEER PROFILES</span><p>{rag.peerCount}</p></div>}
      </div>

      {/* ── JD-RAG Section ── */}
      {jd?.jdMatchScore === null && (
        <Card>
          <h2 className="font-semibold">Posting match unavailable</h2>
          <p className="mt-2 text-sm text-gray-500">Try a posting with a clear requirements section or a labeled skills list.</p>
        </Card>
      )}
      {jd?.jdMatchScore != null && (
        <Card className="border-blue-100 dark:border-blue-900/60 shadow-sm animate-fade-scale">
          <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
                <Target size={22} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Job posting phrases</h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {jd.method === 'labeled-skills'
                    ? 'Matched phrases from the labeled skills lists in the posting.'
                    : 'Checks for the posting’s wording in the extracted resume text.'}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-2xl font-black font-mono-data text-emerald-600 dark:text-emerald-400">
                {jd.matchedKeywords.length}/{jd.totalJDKeywords}
              </span>
              <p className="text-[10px] font-semibold text-gray-400">Phrases found</p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-1.5 text-xs">
              <span className="font-semibold text-gray-700 dark:text-gray-300">Text match</span>
              <span className="font-bold font-mono-data text-emerald-600 dark:text-emerald-400">{jd.jdMatchScore}%</span>
            </div>
            <ProgressBar
              value={jd.jdMatchScore}
              color={jd.jdMatchScore >= 70 ? '#10b981' : jd.jdMatchScore >= 50 ? '#f59e0b' : '#ef4444'}
            />
          </div>

          {/* Matched vs Missing Grid */}
          <div className="grid sm:grid-cols-2 gap-5 mb-5">
            {/* Matched Keywords */}
            <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <h3 className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                  Found in resume ({jd.matchedKeywords.length})
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {jd.matchedKeywords.map((k) => (
                  <span
                    key={k}
                    className="text-xs px-2.5 py-1 bg-white dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg font-medium shadow-xs"
                  >
                    ✓ {k}
                  </span>
                ))}
              </div>
            </div>

            {/* Missing Keywords */}
            <div className="bg-red-50/50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/40 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <XCircle size={15} className="text-red-600 dark:text-red-400 shrink-0" />
                <h3 className="text-xs font-bold text-red-800 dark:text-red-300 uppercase tracking-wider">
                  Wording to review ({jd.missingKeywords.length})
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {jd.missingKeywords.slice(0, 15).map((k) => (
                  <span
                    key={k}
                    className="text-xs px-2.5 py-1 bg-white dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-lg font-medium shadow-xs"
                  >
                    + {k}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Top Priority Action Gaps */}
          {jd.topPriority && jd.topPriority.length > 0 && (
            <div className="bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Zap size={16} className="text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wider">
                    Required phrases to review
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('skills')}
                  className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1"
                >
                  View in Skills Roadmap <ArrowUpRight size={13} />
                </button>
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-300/80 mb-3 leading-relaxed">
                If you have relevant experience, describe where you used these skills or met these requirements.
              </p>
              <div className="flex flex-wrap gap-2">
                {jd.topPriority.map((k) => (
                  <span
                    key={k}
                    className="text-xs px-3 py-1 bg-amber-100 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 rounded-xl font-bold shadow-xs"
                  >
                    ★ {k}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ── Resume-RAG / Peer Benchmarking Section ── */}
      {hasPeers && (
        <Card className="border-blue-100 dark:border-blue-900/60 shadow-sm animate-fade-scale">
          <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0">
                <Users size={22} className="text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Peer benchmarks</h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Compared with {rag.peerCount} profiles with similar skills.
                </p>
              </div>
            </div>
            <TrendingUp size={20} className="text-indigo-500" />
          </div>

          {/* Comparative Metrics Grid */}
          {peerData && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {/* Overall Score */}
              <div className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4 border border-gray-100 dark:border-gray-800 text-center">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Overall Resume Score</p>
                <div className="flex items-baseline justify-center gap-2">
                  <span className="text-2xl font-black font-mono-data text-blue-600 dark:text-blue-400">
                    {det?.overall ?? 0}
                  </span>
                  <span className="text-xs text-gray-400 font-medium">
                    vs {peerData.peerAvgOverall ?? '--'} peer avg
                  </span>
                </div>
                <p className="text-[11px] font-semibold mt-1" style={{
                  color: (det?.overall ?? 0) >= (peerData.peerAvgOverall ?? 0) ? '#10b981' : '#f59e0b'
                }}>
                  {(det?.overall ?? 0) >= (peerData.peerAvgOverall ?? 0) ? '▲ Above Peer Benchmark' : '▼ Below Peer Benchmark'}
                </p>
              </div>

              {/* ATS Score */}
              <div className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4 border border-gray-100 dark:border-gray-800 text-center">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">ATS Parser Rating</p>
                <div className="flex items-baseline justify-center gap-2">
                  <span className="text-2xl font-black font-mono-data text-purple-600 dark:text-purple-400">
                    {det?.atsScore ?? 0}
                  </span>
                  <span className="text-xs text-gray-400 font-medium">
                    vs {peerData.peerAvgAts ?? '--'} peer avg
                  </span>
                </div>
                <p className="text-[11px] font-semibold mt-1" style={{
                  color: (det?.atsScore ?? 0) >= (peerData.peerAvgAts ?? 0) ? '#10b981' : '#f59e0b'
                }}>
                  {(det?.atsScore ?? 0) >= (peerData.peerAvgAts ?? 0) ? '▲ Above Peer Benchmark' : '▼ Below Peer Benchmark'}
                </p>
              </div>

              {/* Skill Count */}
              <div className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4 border border-gray-100 dark:border-gray-800 text-center">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Recognized Skill Count</p>
                <div className="flex items-baseline justify-center gap-2">
                  <span className="text-2xl font-black font-mono-data text-emerald-600 dark:text-emerald-400">
                    {det?.intelligence?.totalSkills ?? 0}
                  </span>
                  <span className="text-xs text-gray-400 font-medium">
                    vs {peerData.peerAvgSkills ?? '--'} peer avg
                  </span>
                </div>
                <p className="text-[11px] font-semibold mt-1" style={{
                  color: (det?.intelligence?.totalSkills ?? 0) >= (peerData.peerAvgSkills ?? 0) ? '#10b981' : '#f59e0b'
                }}>
                  {(det?.intelligence?.totalSkills ?? 0) >= (peerData.peerAvgSkills ?? 0) ? '▲ More Listed Skills' : '▼ Expand Skill Breadth'}
                </p>
              </div>
            </div>
          )}

          {/* Peer Highlights List */}
          {peerData?.peers && peerData.peers.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Top Similar Profiles in Knowledge Base
              </h3>
              {peerData.peers.map((peer, i) => (
                <div
                  key={i}
                  className="bg-gray-50 dark:bg-gray-900/60 rounded-xl p-3.5 border border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                        Peer #{i + 1} Profile
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                        {Math.round(peer.similarity * 100)}% Similarity
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">{peer.summary}</p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 text-right">
                    <div>
                      <p className="text-[10px] text-gray-400">Overall</p>
                      <p className="text-sm font-bold font-mono-data text-blue-600 dark:text-blue-400">{peer.overallScore}/100</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400">ATS Score</p>
                      <p className="text-sm font-bold font-mono-data text-emerald-600 dark:text-emerald-400">{peer.atsScore}/100</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ── Action Footer ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
        <div>
          <h4 className="text-sm font-bold text-blue-900 dark:text-blue-200">Want to test against a different role?</h4>
          <p className="text-xs text-blue-700 dark:text-blue-400 mt-0.5">
            Add a different job description to check which skills to highlight.
          </p>
        </div>
        <a
          href="/analyze"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm shrink-0"
        >
          Try another role <ArrowRight size={13} />
        </a>
      </div>
    </div>
  )
}
