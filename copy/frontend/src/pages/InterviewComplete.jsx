import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiCheckCircle, FiStar, FiTrendingUp, FiLogOut } from 'react-icons/fi'
import api from '@/api/axios'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'

export default function InterviewComplete() {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const { logout } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    api.post('/candidate/session/complete')
      .then(({ data }) => setReport(data))
      .catch(() => toast.error('Could not load report'))
      .finally(() => setLoading(false))
  }, [])

  const handleLogout = () => { logout(); navigate('/') }

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <div className="w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-white/40 text-sm">AI is analyzing your answers…</p>
    </div>
  )

  const score = report?.overall_score ?? 0
  const scoreColor = score >= 7 ? 'text-green-400' : score >= 5 ? 'text-brand-400' : 'text-red-400'

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-2xl w-full space-y-5">
        {/* Header */}
        <div className="card text-center border-green-500/20">
          <div className="w-16 h-16 rounded-full bg-green-500/15 flex items-center justify-center mx-auto mb-4">
            <FiCheckCircle className="text-green-400" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Interview Complete!</h1>
          <p className="text-white/40">Great job, {report?.candidate_name}. Here are your results.</p>
        </div>

        {/* Score */}
        <div className="card text-center">
          <div className="text-xs text-white/40 uppercase tracking-wider mb-2">Overall Score</div>
          <div className={`text-6xl font-extrabold mb-1 ${scoreColor}`}>{score.toFixed(1)}</div>
          <div className="text-white/30 text-sm">out of 10</div>
        </div>

        {/* Category scores */}
        {report?.category_scores && (
          <div className="card">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2"><FiStar size={16} className="text-brand-400" /> Category Breakdown</h3>
            <div className="space-y-3">
              {Object.entries(report.category_scores).map(([key, val]) => (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-white/60 capitalize">{key.replace('_', ' ')}</span>
                    <span className="text-white font-medium">{val}/10</span>
                  </div>
                  <div className="h-1.5 bg-white/5 rounded-full">
                    <motion.div
                      className="h-full bg-brand-500 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${(val / 10) * 100}%` }}
                      transition={{ delay: 0.3, duration: 0.8 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Summary */}
        {report?.ai_summary && (
          <div className="card border-brand-500/20">
            <h3 className="font-semibold text-white mb-3 flex items-center gap-2"><FiTrendingUp size={16} className="text-brand-400" /> AI Assessment</h3>
            <p className="text-white/60 text-sm leading-relaxed">{report.ai_summary}</p>
          </div>
        )}

        {/* Strengths & weaknesses */}
        {(report?.strengths?.length > 0 || report?.weaknesses?.length > 0) && (
          <div className="grid grid-cols-2 gap-4">
            <div className="card border-green-500/20">
              <h4 className="text-sm font-semibold text-green-400 mb-3">✅ Strengths</h4>
              <ul className="space-y-1.5">
                {report.strengths.map((s, i) => (
                  <li key={i} className="text-sm text-white/60">• {s}</li>
                ))}
              </ul>
            </div>
            <div className="card border-yellow-500/20">
              <h4 className="text-sm font-semibold text-yellow-400 mb-3">⚠️ Improve</h4>
              <ul className="space-y-1.5">
                {report.weaknesses.map((w, i) => (
                  <li key={i} className="text-sm text-white/60">• {w}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {report?.tab_switches > 0 && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-sm text-red-300">
            ⚠️ {report.tab_switches} tab switch(es) detected during the interview.
          </div>
        )}

        <button onClick={handleLogout} className="btn-secondary w-full py-3 flex items-center justify-center gap-2">
          <FiLogOut size={16} /> Exit Portal
        </button>
      </motion.div>
    </div>
  )
}
