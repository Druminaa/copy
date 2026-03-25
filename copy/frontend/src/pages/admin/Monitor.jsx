import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FiAlertTriangle, FiCheckCircle, FiClock, FiEye } from 'react-icons/fi'
import api from '@/api/axios'

const statusConfig = {
  completed:   { badge: 'badge-success', icon: FiCheckCircle },
  in_progress: { badge: 'badge-primary',  icon: FiClock },
  pending:     { badge: 'badge-muted',    icon: FiClock },
  flagged:     { badge: 'badge-danger',   icon: FiAlertTriangle },
}

export default function AdminMonitor() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const load = () => api.get('/admin/sessions').then(({ data }) => { setSessions(data) }).finally(() => setLoading(false))
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t) }, [])

  const filtered = filter === 'all' ? sessions : sessions.filter(s => s.status === filter)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Live Monitor</h1>
          <p className="text-white/40 text-sm mt-1">Auto-refreshes every 15 seconds</p>
        </div>
        <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1.5">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-green-400 text-xs font-medium">Live</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {['all', 'in_progress', 'completed', 'pending', 'flagged'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              filter === f
                ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                : 'text-white/40 hover:text-white border border-white/5 hover:border-white/15'
            }`}
          >
            {f.replace('_', ' ')}
            <span className="ml-1.5 text-xs opacity-60">
              ({f === 'all' ? sessions.length : sessions.filter(s => s.status === f).length})
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full data-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Interview</th>
                <th>Status</th>
                <th>Score</th>
                <th>Violations</th>
                <th>Started</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="text-center text-white/30 py-12">No sessions found</td></tr>
              )}
              {filtered.map((s, i) => {
                const cfg = statusConfig[s.status] || statusConfig.pending
                return (
                  <motion.tr
                    key={s.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <td>
                      <div className="font-medium text-white">{s.candidate_name}</div>
                      <div className="text-xs text-white/30">{s.candidate_email}</div>
                    </td>
                    <td>
                      <div className="text-white/70">{s.interview_title}</div>
                      <div className="text-xs text-white/30">{s.job_role}</div>
                    </td>
                    <td>
                      <span className={`badge ${cfg.badge} flex items-center gap-1.5 w-fit`}>
                        {s.status === 'in_progress' && <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />}
                        {s.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      {s.overall_score != null
                        ? <span className={`font-bold ${s.overall_score >= 7 ? 'text-green-400' : s.overall_score >= 5 ? 'text-brand-400' : 'text-red-400'}`}>
                            {s.overall_score.toFixed(1)}/10
                          </span>
                        : <span className="text-white/20">—</span>}
                    </td>
                    <td>
                      {s.tab_switches > 0 || s.cheating_flags?.length > 0 ? (
                        <div className="flex items-center gap-1.5 text-yellow-400">
                          <FiAlertTriangle size={13} />
                          <span className="text-sm">{s.tab_switches} switches</span>
                        </div>
                      ) : (
                        <span className="text-white/20 text-sm">None</span>
                      )}
                    </td>
                    <td className="text-white/40 text-sm">
                      {s.started_at ? new Date(s.started_at).toLocaleString() : 'Not started'}
                    </td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
