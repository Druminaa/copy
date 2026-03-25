import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiPlus, FiTrash2, FiZap, FiEdit2, FiChevronDown, FiArrowUp, FiArrowDown, FiX } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '@/api/axios'

const difficulties = ['easy', 'medium', 'hard']
const questionTypes = ['technical', 'behavioral', 'situational']

const typeBadgeClass = { technical: 'badge-primary', behavioral: 'badge-warning', situational: 'badge-muted' }

const emptyManualQ = { text: '', type: 'technical', time_limit: 120 }

function QuestionList({ questions, onDelete, onRegenerate, onMoveUp, onMoveDown, aiGenLoading, regenIdx }) {
  if (questions.length === 0) return null
  return (
    <div className="border border-white/10 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/5 flex items-center justify-between">
        <span className="text-sm text-white/60 font-medium">{questions.length} Question{questions.length !== 1 ? 's' : ''}</span>
      </div>
      <div className="max-h-56 overflow-y-auto divide-y divide-white/5">
        {questions.map((q, i) => (
          <div key={q.question_id || i} className="px-4 py-2.5 flex items-start gap-3 group">
            <span className="text-white/20 text-xs mt-1 shrink-0 w-4">{i + 1}.</span>
            <span className="text-white/80 text-sm flex-1 leading-snug">{q.text}</span>
            <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className={`badge text-[10px] ${typeBadgeClass[q.type] || 'badge-muted'}`}>{q.type}</span>
              {onMoveUp && (
                <>
                  <button onClick={() => onMoveUp(i)} disabled={i === 0} className="p-1 rounded hover:bg-white/10 text-white/30 hover:text-white disabled:opacity-20 transition-colors"><FiArrowUp size={12} /></button>
                  <button onClick={() => onMoveDown(i)} disabled={i === questions.length - 1} className="p-1 rounded hover:bg-white/10 text-white/30 hover:text-white disabled:opacity-20 transition-colors"><FiArrowDown size={12} /></button>
                </>
              )}
              {onRegenerate && (
                <button onClick={() => onRegenerate(i)} disabled={aiGenLoading} className="p-1 rounded hover:bg-brand-500/20 text-white/30 hover:text-brand-400 transition-colors" title="Regenerate">
                  {regenIdx === i && aiGenLoading ? <span className="w-3 h-3 border border-brand-400 border-t-transparent rounded-full animate-spin block" /> : <FiZap size={12} />}
                </button>
              )}
              <button onClick={() => onDelete(i)} className="p-1 rounded hover:bg-red-500/10 text-white/30 hover:text-red-400 transition-colors"><FiTrash2 size={12} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AdminInterviews() {
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [tab, setTab] = useState('ai') // 'ai' | 'manual'
  const [aiGenLoading, setAiGenLoading] = useState(false)
  const [regenIdx, setRegenIdx] = useState(null)
  const [expanded, setExpanded] = useState(null)

  const [form, setForm] = useState({
    title: '', job_role: '', difficulty: 'medium',
    skills: '', total_time_minutes: 30, questions: []
  })
  const [aiForm, setAiForm] = useState({ job_role: '', difficulty: 'medium', skills: '', count: 10 })
  const [manualQ, setManualQ] = useState(emptyManualQ)

  const load = () => api.get('/admin/interviews').then(({ data }) => { setInterviews(data); setLoading(false) })
  useEffect(() => { load() }, [])

  const handleAIGenerate = async () => {
    if (!aiForm.job_role) { toast.error('Enter a job role'); return }
    setAiGenLoading(true)
    try {
      const { data } = await api.post('/ai/generate-questions', {
        job_role: aiForm.job_role,
        difficulty: aiForm.difficulty,
        skills: aiForm.skills.split(',').map(s => s.trim()).filter(Boolean),
        count: Number(aiForm.count),
      })
      setForm(f => ({
        ...f,
        title: f.title || `${aiForm.job_role} Interview`,
        job_role: aiForm.job_role,
        difficulty: aiForm.difficulty,
        skills: aiForm.skills,
        questions: [...f.questions, ...data.questions],
      }))
      toast.success(`${data.count} questions generated!`)
    } catch {
      toast.error('AI generation failed. Check your OpenAI key.')
    } finally { setAiGenLoading(false) }
  }

  const handleRegenSingle = async (idx) => {
    if (!aiForm.job_role && !form.job_role) { toast.error('Set a job role first'); return }
    setRegenIdx(idx)
    setAiGenLoading(true)
    try {
      const { data } = await api.post('/ai/generate-questions', {
        job_role: aiForm.job_role || form.job_role,
        difficulty: form.difficulty,
        skills: (aiForm.skills || form.skills).split(',').map(s => s.trim()).filter(Boolean),
        count: 1,
      })
      if (data.questions?.[0]) {
        setForm(f => {
          const qs = [...f.questions]
          qs[idx] = data.questions[0]
          return { ...f, questions: qs }
        })
        toast.success('Question regenerated')
      }
    } catch { toast.error('Regeneration failed') }
    finally { setAiGenLoading(false); setRegenIdx(null) }
  }

  const handleAddManual = () => {
    if (!manualQ.text.trim()) { toast.error('Enter question text'); return }
    const q = {
      question_id: `manual_${Date.now()}`,
      text: manualQ.text.trim(),
      type: manualQ.type,
      time_limit: Number(manualQ.time_limit) || 120,
    }
    setForm(f => ({ ...f, questions: [...f.questions, q] }))
    setManualQ(emptyManualQ)
  }

  const handleDeleteQ = (idx) => setForm(f => ({ ...f, questions: f.questions.filter((_, i) => i !== idx) }))

  const handleMoveUp = (idx) => {
    if (idx === 0) return
    setForm(f => {
      const qs = [...f.questions];
      [qs[idx - 1], qs[idx]] = [qs[idx], qs[idx - 1]]
      return { ...f, questions: qs }
    })
  }

  const handleMoveDown = (idx) => {
    setForm(f => {
      if (idx >= f.questions.length - 1) return f
      const qs = [...f.questions];
      [qs[idx], qs[idx + 1]] = [qs[idx + 1], qs[idx]]
      return { ...f, questions: qs }
    })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (form.questions.length === 0) { toast.error('Add at least one question'); return }
    try {
      await api.post('/admin/interviews', {
        ...form,
        skills: typeof form.skills === 'string' ? form.skills.split(',').map(s => s.trim()).filter(Boolean) : form.skills,
        total_time_minutes: Number(form.total_time_minutes),
      })
      toast.success('Interview set created!')
      setShowForm(false)
      setForm({ title: '', job_role: '', difficulty: 'medium', skills: '', total_time_minutes: 30, questions: [] })
      setAiForm({ job_role: '', difficulty: 'medium', skills: '', count: 10 })
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this interview set?')) return
    await api.delete(`/admin/interviews/${id}`)
    toast.success('Deleted')
    load()
  }

  const closeForm = () => {
    setShowForm(false)
    setTab('ai')
    setForm({ title: '', job_role: '', difficulty: 'medium', skills: '', total_time_minutes: 30, questions: [] })
    setManualQ(emptyManualQ)
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 md:mb-8">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white">Interviews</h1>
          <p className="text-white/40 text-sm mt-1">Create and manage interview question sets</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2 self-start sm:self-auto">
          <FiPlus size={16} /> New Interview Set
        </button>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-start justify-center z-50 p-0 sm:p-4 sm:pt-8 overflow-y-auto"
            onClick={(e) => e.target === e.currentTarget && closeForm()}
          >
            <motion.div
              initial={{ scale: 0.97, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.97 }}
              className="w-full sm:max-w-2xl sm:mb-8 min-h-screen sm:min-h-0 bg-[hsl(var(--card))] sm:rounded-xl border-0 sm:border border-[hsl(var(--border))] p-5 md:p-6"
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-white">Create Interview Set</h2>
                <button onClick={closeForm} className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"><FiX size={18} /></button>
              </div>

              {/* Interview info fields — always visible */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                <div className="sm:col-span-2">
                  <label className="label">Interview Title *</label>
                  <input required className="input" placeholder="e.g. Senior React Developer Interview" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                </div>
                <div>
                  <label className="label">Job Role</label>
                  <input className="input" placeholder="React Developer" value={form.job_role} onChange={e => setForm({ ...form, job_role: e.target.value })} />
                </div>
                <div>
                  <label className="label">Difficulty</label>
                  <select className="input" value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })}>
                    {difficulties.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Total Duration (min)</label>
                  <input className="input" type="number" value={form.total_time_minutes} onChange={e => setForm({ ...form, total_time_minutes: e.target.value })} />
                </div>
                <div>
                  <label className="label">Skills (comma-separated)</label>
                  <input className="input" placeholder="React, TypeScript" value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} />
                </div>
              </div>

              {/* Tab switcher */}
              <div className="flex rounded-lg border border-white/10 p-1 mb-5 bg-white/5">
                <button
                  onClick={() => setTab('ai')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${tab === 'ai' ? 'bg-brand-500 text-white shadow' : 'text-white/50 hover:text-white'}`}
                >
                  <FiZap size={14} /> AI Generate
                </button>
                <button
                  onClick={() => setTab('manual')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${tab === 'manual' ? 'bg-brand-500 text-white shadow' : 'text-white/50 hover:text-white'}`}
                >
                  <FiEdit2 size={14} /> Write Manually
                </button>
              </div>

              {/* AI Tab */}
              {tab === 'ai' && (
                <div className="bg-brand-500/10 border border-brand-500/20 rounded-xl p-4 mb-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <div>
                      <label className="label">Job Role *</label>
                      <input className="input" placeholder="e.g. React Developer" value={aiForm.job_role} onChange={e => setAiForm({ ...aiForm, job_role: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Difficulty</label>
                      <select className="input" value={aiForm.difficulty} onChange={e => setAiForm({ ...aiForm, difficulty: e.target.value })}>
                        {difficulties.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Skills (comma-separated)</label>
                      <input className="input" placeholder="React, TypeScript, REST APIs" value={aiForm.skills} onChange={e => setAiForm({ ...aiForm, skills: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Number of Questions</label>
                      <input className="input" type="number" min={1} max={20} value={aiForm.count} onChange={e => setAiForm({ ...aiForm, count: e.target.value })} />
                    </div>
                  </div>
                  <button onClick={handleAIGenerate} disabled={aiGenLoading} className="btn-primary flex items-center gap-2 text-sm">
                    {aiGenLoading && regenIdx === null
                      ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating…</>
                      : <><FiZap size={14} /> Generate with AI</>}
                  </button>
                </div>
              )}

              {/* Manual Tab */}
              {tab === 'manual' && (
                <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-5 space-y-3">
                  <div>
                    <label className="label">Question Text *</label>
                    <textarea
                      className="input resize-none"
                      rows={3}
                      placeholder="Enter your question here…"
                      value={manualQ.text}
                      onChange={e => setManualQ({ ...manualQ, text: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label">Type</label>
                      <select className="input" value={manualQ.type} onChange={e => setManualQ({ ...manualQ, type: e.target.value })}>
                        {questionTypes.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Time Limit (sec)</label>
                      <input className="input" type="number" min={30} max={600} value={manualQ.time_limit} onChange={e => setManualQ({ ...manualQ, time_limit: e.target.value })} />
                    </div>
                  </div>
                  <button onClick={handleAddManual} className="btn-primary flex items-center gap-2 text-sm">
                    <FiPlus size={14} /> Add Question
                  </button>
                </div>
              )}

              {/* Shared question preview */}
              <QuestionList
                questions={form.questions}
                onDelete={handleDeleteQ}
                onRegenerate={tab === 'ai' ? handleRegenSingle : null}
                onMoveUp={handleMoveUp}
                onMoveDown={handleMoveDown}
                aiGenLoading={aiGenLoading}
                regenIdx={regenIdx}
              />

              {/* Actions */}
              <form onSubmit={handleSave}>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={closeForm} className="btn-secondary flex-1">Cancel</button>
                  <button type="submit" className="btn-primary flex-1">
                    Save Interview Set {form.questions.length > 0 && `(${form.questions.length}Q)`}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* List */}
      <div className="space-y-3">
        {loading && <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>}
        {!loading && interviews.length === 0 && (
          <div className="card text-center py-16 text-white/30">
            <p className="text-lg mb-2">No interview sets yet</p>
            <p className="text-sm">Create one using the button above.</p>
          </div>
        )}
        {interviews.map(i => (
          <div key={i.id} className="card hover:border-white/15 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">{i.title}</div>
                <div className="text-sm text-white/40">{i.job_role} • {i.difficulty} • {i.questions.length} questions • {i.total_time_minutes} min</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-white/30 hidden sm:block">{i.assigned_candidates?.length || 0} assigned</span>
                <button onClick={() => setExpanded(expanded === i.id ? null : i.id)} className="p-2 rounded hover:bg-white/5 text-white/40 hover:text-white transition-colors">
                  <FiChevronDown size={15} className={`transition-transform ${expanded === i.id ? 'rotate-180' : ''}`} />
                </button>
                <button onClick={() => handleDelete(i.id)} className="p-2 rounded hover:bg-red-500/10 text-white/30 hover:text-red-400 transition-colors">
                  <FiTrash2 size={15} />
                </button>
              </div>
            </div>
            <AnimatePresence>
              {expanded === i.id && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mt-4">
                  <div className="border-t border-white/5 pt-4 space-y-2">
                    {i.questions.map((q, idx) => (
                      <div key={q.question_id} className="flex gap-3 text-sm">
                        <span className="text-white/20 shrink-0">{idx + 1}.</span>
                        <span className="text-white/70">{q.text}</span>
                        <span className={`ml-auto shrink-0 badge ${typeBadgeClass[q.type] || 'badge-muted'}`}>{q.type}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  )
}
