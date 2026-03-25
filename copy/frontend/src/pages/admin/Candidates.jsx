import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiPlus, FiTrash2, FiMail, FiUser, FiToggleLeft, FiToggleRight, FiSearch } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '@/api/axios'

const statusBadge = (s) => {
  const map = { completed: 'badge-success', in_progress: 'badge-primary', pending: 'badge-muted', flagged: 'badge-danger', not_started: 'badge-muted' }
  return <span className={`badge ${map[s] || 'badge-muted'}`}>{s?.replace('_', ' ')}</span>
}

export default function AdminCandidates() {
  const [candidates, setCandidates] = useState([])
  const [interviews, setInterviews] = useState([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showAssign, setShowAssign] = useState(null)
  const [form, setForm] = useState({ email: '', full_name: '', job_role: '' })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    const [c, i] = await Promise.all([api.get('/admin/candidates'), api.get('/admin/interviews')])
    setCandidates(c.data)
    setInterviews(i.data)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post('/admin/candidates', { ...form, role: 'candidate' })
      toast.success(`Credentials sent to ${form.email}`)
      setShowForm(false)
      setForm({ email: '', full_name: '', job_role: '' })
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add candidate')
    } finally { setSubmitting(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this candidate?')) return
    await api.delete(`/admin/candidates/${id}`)
    toast.success('Candidate removed')
    load()
  }

  const handleToggle = async (id) => {
    await api.patch(`/admin/candidates/${id}/toggle`)
    load()
  }

  const handleAssign = async (candidateId, interviewId) => {
    await api.post(`/admin/interviews/${interviewId}/assign`, { candidate_ids: [candidateId] })
    toast.success('Interview assigned!')
    setShowAssign(null)
    load()
  }

  const filtered = candidates.filter(c =>
    c.full_name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 md:mb-8">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white">Candidates</h1>
          <p className="text-white/40 text-sm mt-1">{candidates.length} total candidates</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2 self-start sm:self-auto">
          <FiPlus size={16} /> Add Candidate
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
        <input
          className="input pl-11 w-full sm:max-w-sm"
          placeholder="Search candidates…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Add Form Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={(e) => e.target === e.currentTarget && setShowForm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 16 }}
              className="card w-full max-w-md"
            >
              <h2 className="text-lg font-bold text-white mb-5">Add New Candidate</h2>
              <form onSubmit={handleAdd} className="space-y-4">
                <div>
                  <label className="label">Full Name</label>
                  <input required className="input" placeholder="John Doe" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
                </div>
                <div>
                  <label className="label">Email Address</label>
                  <input required type="email" className="input" placeholder="john@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div>
                  <label className="label">Job Role</label>
                  <input className="input" placeholder="e.g. Frontend Developer" value={form.job_role} onChange={e => setForm({ ...form, job_role: e.target.value })} />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary flex-1">
                    {submitting ? 'Creating…' : 'Create & Send Email'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assign Modal */}
      <AnimatePresence>
        {showAssign && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={(e) => e.target === e.currentTarget && setShowAssign(null)}
          >
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="card w-full max-w-md">
              <h2 className="text-lg font-bold text-white mb-4">Assign Interview</h2>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {interviews.length === 0 && <p className="text-white/40 text-sm">No interviews created yet.</p>}
                {interviews.map(i => (
                  <button
                    key={i.id}
                    onClick={() => handleAssign(showAssign, i.id)}
                    className="w-full text-left px-4 py-3 rounded-lg border border-white/10 hover:border-brand-500/40 hover:bg-brand-500/10 transition-all"
                  >
                    <div className="text-sm font-medium text-white">{i.title}</div>
                    <div className="text-xs text-white/40">{i.job_role} • {i.difficulty} • {i.questions.length}Q</div>
                  </button>
                ))}
              </div>
              <button onClick={() => setShowAssign(null)} className="btn-secondary w-full mt-4">Cancel</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table — desktop */}
      <div className="card p-0 overflow-hidden hidden md:block">
        {loading ? (
          <div className="p-12 flex justify-center"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <table className="w-full data-table">
            <thead><tr>
              <th>Candidate</th><th>Job Role</th><th>Status</th><th>Score</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={5} className="text-center text-white/30 py-12">No candidates found</td></tr>
              )}
              {filtered.map(c => (
                <tr key={c.id} className={!c.is_active ? 'opacity-50' : ''}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-bold">
                        {c.full_name[0]}
                      </div>
                      <div>
                        <div className="font-medium text-white">{c.full_name}</div>
                        <div className="text-xs text-white/40">{c.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="text-white/60">{c.job_role || '—'}</span></td>
                  <td>{statusBadge(c.session_status)}</td>
                  <td>
                    {c.overall_score != null
                      ? <span className="font-bold text-white">{c.overall_score.toFixed(1)}/10</span>
                      : <span className="text-white/20">—</span>}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setShowAssign(c.id)} className="p-1.5 rounded hover:bg-white/5 text-white/40 hover:text-white transition-colors" title="Assign Interview">
                        <FiMail size={15} />
                      </button>
                      <button onClick={() => handleToggle(c.id)} className={`p-1.5 rounded hover:bg-white/5 transition-colors ${c.is_active ? 'text-green-400' : 'text-white/30'}`} title={c.is_active ? 'Deactivate' : 'Activate'}>
                        {c.is_active ? <FiToggleRight size={17} /> : <FiToggleLeft size={17} />}
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="p-1.5 rounded hover:bg-red-500/10 text-white/30 hover:text-red-400 transition-colors" title="Delete">
                        <FiTrash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Cards — mobile */}
      <div className="md:hidden space-y-3">
        {loading && <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>}
        {!loading && filtered.length === 0 && <div className="card text-center py-12 text-white/30">No candidates found</div>}
        {filtered.map(c => (
          <div key={c.id} className={`card space-y-3 ${!c.is_active ? 'opacity-50' : ''}`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 font-bold shrink-0">
                {c.full_name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-white truncate">{c.full_name}</div>
                <div className="text-xs text-white/40 truncate">{c.email}</div>
              </div>
              {statusBadge(c.session_status)}
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-white/40">{c.job_role || '—'}</span>
              <span className="font-bold text-white">
                {c.overall_score != null ? `${c.overall_score.toFixed(1)}/10` : '—'}
              </span>
            </div>
            <div className="flex items-center gap-2 pt-1 border-t border-white/5">
              <button onClick={() => setShowAssign(c.id)} className="flex-1 btn-secondary text-xs py-1.5 flex items-center justify-center gap-1.5">
                <FiMail size={13} /> Assign
              </button>
              <button onClick={() => handleToggle(c.id)} className={`flex-1 text-xs py-1.5 rounded-lg border transition-colors flex items-center justify-center gap-1.5 ${c.is_active ? 'border-green-500/20 text-green-400 bg-green-500/10' : 'border-white/10 text-white/40 bg-white/5'}`}>
                {c.is_active ? <FiToggleRight size={14} /> : <FiToggleLeft size={14} />}
                {c.is_active ? 'Active' : 'Inactive'}
              </button>
              <button onClick={() => handleDelete(c.id)} className="p-2 rounded-lg hover:bg-red-500/10 text-white/30 hover:text-red-400 border border-white/10 transition-colors">
                <FiTrash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
