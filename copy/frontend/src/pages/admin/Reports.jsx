import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FiDownload, FiSearch, FiChevronDown, FiChevronRight } from 'react-icons/fi'
import api from '@/api/axios'
import toast from 'react-hot-toast'

const ScoreRing = ({ score }) => {
  const color = score >= 7 ? '#22c55e' : score >= 5 ? '#6366f1' : '#ef4444'
  return (
    <div className="relative w-14 h-14">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
        <circle cx="28" cy="28" r="22" fill="none" stroke={color} strokeWidth="4"
          strokeDasharray={`${(score / 10) * 138.2} 138.2`} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">{score?.toFixed(1)}</div>
    </div>
  )
}

export default function AdminReports() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [downloading, setDownloading] = useState(null)

  useEffect(() => {
    api.get('/admin/reports').then(({ data }) => { setReports(data) }).finally(() => setLoading(false))
  }, [])

  const handleDownload = async (sessionId, name) => {
    setDownloading(sessionId)
    try {
      const res = await api.get(`/admin/reports/${sessionId}/pdf`, { responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `report_${name.replace(/\s/g, '_')}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('PDF downloaded!')
    } catch { toast.error('Failed to download PDF') }
    setDownloading(null)
  }

  const filtered = reports.filter(r =>
    r.candidate_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.job_role?.toLowerCase().includes(search.toLowerCase())
  )

  // Sort by score desc
  const sorted = [...filtered].sort((a, b) => (b.overall_score || 0) - (a.overall_score || 0))

  return (
    <div className="p-4 md:p-8">
      <div className="mb-6 md:mb-8">
        <h1 className="text-xl md:text-2xl font-bold text-white">Reports & Analytics</h1>
        <p className="text-white/40 text-sm mt-1">{reports.length} completed interviews</p>
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
        <input className="input pl-11 w-full sm:max-w-sm" placeholder="Search by name or role…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading && <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>}

      <div className="space-y-3">
        {!loading && sorted.length === 0 && (
          <div className="card text-center py-16 text-white/30">No reports yet. Reports appear after candidates complete interviews.</div>
        )}
        {sorted.map((r, idx) => (
          <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }} className="card hover:border-white/15 transition-colors">
            <div className="flex items-center gap-3 md:gap-4">
              {/* Rank */}
              <div className="text-lg font-bold text-white/20 w-6 text-center">#{idx + 1}</div>
              {/* Score ring */}
              <ScoreRing score={r.overall_score} />
              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-white">{r.candidate_name}</div>
                <div className="text-xs text-white/40">{r.job_role} • {r.answers_count} questions • {r.time_taken_minutes} min</div>
                {(r.tab_switches > 0 || r.cheating_flags?.length > 0) && (
                  <div className="text-xs text-red-400 mt-0.5">⚠️ {r.tab_switches} tab switches</div>
                )}
                {/* Category pills — sm+ inline under name */}
                {r.category_scores && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5 lg:hidden">
                    {Object.entries(r.category_scores).map(([k, v]) => (
                      <div key={k} className="bg-white/5 border border-white/8 rounded px-2 py-0.5 text-[10px] text-white/50">
                        <span className="font-bold text-white/80">{v}</span> {k.replace('_', ' ')}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* Category pills — lg+ separate column */}
              <div className="hidden lg:flex gap-2 text-xs">
                {r.category_scores && Object.entries(r.category_scores).map(([k, v]) => (
                  <div key={k} className="bg-white/5 border border-white/8 rounded-lg px-2.5 py-1.5 text-center">
                    <div className="font-bold text-white">{v}</div>
                    <div className="text-white/30 capitalize text-[10px]">{k.replace('_', ' ')}</div>
                  </div>
                ))}
              </div>
              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleDownload(r.session_id, r.candidate_name)}
                  disabled={downloading === r.session_id}
                  className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5"
                >
                  {downloading === r.session_id
                    ? <span className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
                    : <FiDownload size={13} />}
                  PDF
                </button>
                <button
                  onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                  className="p-2 rounded hover:bg-white/5 text-white/40 hover:text-white transition-colors"
                >
                  {expanded === r.id ? <FiChevronDown size={15} /> : <FiChevronRight size={15} />}
                </button>
              </div>
            </div>

            {/* Expanded detail */}
            {expanded === r.id && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-5 pt-5 border-t border-white/5 space-y-4">
                {r.ai_summary && (
                  <div className="bg-brand-500/10 border-l-2 border-brand-500 rounded-r-lg px-4 py-3 text-sm text-white/70 leading-relaxed">
                    <span className="text-brand-400 font-semibold text-xs uppercase tracking-wider block mb-1">AI Summary</span>
                    {r.ai_summary}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {r.strengths?.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-green-400 mb-2">✅ Strengths</div>
                      <ul className="space-y-1">{r.strengths.map((s, i) => <li key={i} className="text-sm text-white/60">• {s}</li>)}</ul>
                    </div>
                  )}
                  {r.weaknesses?.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-yellow-400 mb-2">⚠️ Areas to Improve</div>
                      <ul className="space-y-1">{r.weaknesses.map((w, i) => <li key={i} className="text-sm text-white/60">• {w}</li>)}</ul>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  )
}
