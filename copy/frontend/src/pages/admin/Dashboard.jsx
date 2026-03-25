import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FiUsers, FiCheckCircle, FiClock, FiBarChart2, FiAlertTriangle } from 'react-icons/fi'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import api from '@/api/axios'

const StatCard = ({ icon: Icon, label, value, color, delay }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="stats-card">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
      <Icon size={22} />
    </div>
    <div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-sm text-white/40">{label}</div>
    </div>
  </motion.div>
)

const tooltipStyle = { backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f1f5f9' }

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/admin/dashboard').then(({ data }) => setData(data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>

  const stats = [
    { icon: FiUsers,        label: 'Total Candidates',  value: data?.total_candidates || 0,      color: 'bg-brand-500/15 text-brand-400',  delay: 0 },
    { icon: FiCheckCircle,  label: 'Completed',         value: data?.completed_sessions || 0,    color: 'bg-green-500/15 text-green-400',  delay: 0.05 },
    { icon: FiClock,        label: 'Pending',            value: data?.pending_sessions || 0,      color: 'bg-yellow-500/15 text-yellow-400',delay: 0.1 },
    { icon: FiBarChart2,    label: 'Avg Score',          value: `${data?.average_score || 0}/10`, color: 'bg-purple-500/15 text-purple-400',delay: 0.15 },
    { icon: FiAlertTriangle,label: 'Flagged',            value: data?.flagged_sessions || 0,      color: 'bg-red-500/15 text-red-400',      delay: 0.2 },
  ]

  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-white/40 text-sm mt-1">Overview of all interview activity</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-4">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4 md:gap-6">
        <div className="card">
          <h3 className="font-semibold text-white mb-1">Score Distribution</h3>
          <p className="text-xs text-white/30 mb-5">Number of candidates by score range</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data?.score_distribution || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="range" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} name="Candidates" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-white mb-4">Recent Sessions</h3>
          <div className="space-y-3">
            {(data?.recent_sessions || []).length === 0 && (
              <p className="text-white/30 text-sm">No completed sessions yet.</p>
            )}
            {(data?.recent_sessions || []).map((s) => (
              <div key={s.session_id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                <div>
                  <div className="text-sm font-medium text-white">{s.candidate_name}</div>
                  <div className="text-xs text-white/30">{s.completed_at ? new Date(s.completed_at).toLocaleDateString() : '-'}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-white">{s.score?.toFixed(1)}/10</span>
                  <span className={`badge ${s.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{s.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
