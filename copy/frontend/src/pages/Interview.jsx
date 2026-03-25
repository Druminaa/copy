import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FiMic, FiMicOff, FiSend, FiAlertTriangle, FiClock, FiVolume2 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '@/api/axios'
import { useAuthStore } from '@/store/authStore'

export default function Interview() {
  const { user } = useAuthStore()
  const navigate = useNavigate()

  const [interview, setInterview] = useState(null)
  const [sessionId, setSessionId] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [started, setStarted] = useState(false)
  const [timeLeft, setTimeLeft] = useState(null)
  const [totalTimeLeft, setTotalTimeLeft] = useState(null)
  const [tabWarnings, setTabWarnings] = useState(0)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const timerRef = useRef(null)
  const totalTimerRef = useRef(null)
  const recognitionRef = useRef(null)
  const startTimeRef = useRef(null)
  const wsRef = useRef(null)

  // ── Load interview ──────────────────────────────────────────────────────
  useEffect(() => {
    api.get('/candidate/interview').then(({ data }) => {
      setInterview(data)
      setSessionId(data.session_id)
      setTotalTimeLeft(data.total_time_minutes * 60)
      setLoading(false)
    }).catch(() => {
      toast.error('No interview assigned to your account.')
      setLoading(false)
    })
  }, [])

  // ── Fullscreen enforcement ───────────────────────────────────────────────
  useEffect(() => {
    const enterFS = () => document.documentElement.requestFullscreen?.()
    enterFS()
    const onFSChange = () => {
      if (!document.fullscreenElement) {
        flagCheat('fullscreen_exit')
        toast.error('⚠️ Please remain in fullscreen mode!')
        setTimeout(enterFS, 500)
      }
    }
    document.addEventListener('fullscreenchange', onFSChange)
    return () => document.removeEventListener('fullscreenchange', onFSChange)
  }, [])

  // ── Tab-switch detection ─────────────────────────────────────────────────
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && started) {
        flagCheat('tab_switch')
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [started])

  const flagCheat = useCallback(async (type) => {
    try {
      const { data } = await api.post('/candidate/session/flag', { event_type: type })
      setTabWarnings(data.tab_switches || 0)
      if (data.auto_submit) {
        toast.error('Too many violations. Interview auto-submitting.')
        handleComplete()
      } else {
        toast.error(`⚠️ Warning: ${type.replace('_', ' ')} detected! (${data.tab_switches}/3)`)
      }
    } catch {}
  }, [started])

  // ── WebSocket ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!sessionId) return
    const wsUrl = `${import.meta.env.VITE_WS_URL || 'ws://localhost:8000'}/ws/interview/${sessionId}`
    wsRef.current = new WebSocket(wsUrl)
    wsRef.current.onmessage = (e) => {
      const data = JSON.parse(e.data)
      if (data.event === 'warning') toast.error(data.message)
    }
    return () => wsRef.current?.close()
  }, [sessionId])

  // ── Start interview ──────────────────────────────────────────────────────
  const handleStart = async () => {
    try {
      await api.post('/candidate/session/start')
      setStarted(true)
      startTimeRef.current = Date.now()
      startQuestionTimer()
      startTotalTimer()
      speakQuestion(interview.questions[0]?.text)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not start session')
    }
  }

  // ── Timers ───────────────────────────────────────────────────────────────
  const startQuestionTimer = () => {
    clearInterval(timerRef.current)
    const q = interview?.questions?.[currentIndex]
    setTimeLeft(q?.time_limit_seconds || 120)
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(timerRef.current); handleSubmitAnswer(true); return 0 }
        return t - 1
      })
    }, 1000)
  }

  const startTotalTimer = () => {
    clearInterval(totalTimerRef.current)
    totalTimerRef.current = setInterval(() => {
      setTotalTimeLeft((t) => {
        if (t <= 1) { clearInterval(totalTimerRef.current); handleComplete(); return 0 }
        return t - 1
      })
    }, 1000)
  }

  const fmt = (s) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`

  // ── Text-to-Speech ───────────────────────────────────────────────────────
  const speakQuestion = (text) => {
    if (!text || !window.speechSynthesis) return
    window.speechSynthesis.cancel()
    setSpeaking(true)
    const utt = new SpeechSynthesisUtterance(text)
    utt.rate = 0.9
    utt.onend = () => setSpeaking(false)
    window.speechSynthesis.speak(utt)
  }

  // ── Speech-to-Text ───────────────────────────────────────────────────────
  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) { toast.error('Speech recognition not supported in this browser.'); return }
    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join('')
      setAnswer(transcript)
    }
    recognition.onend = () => setListening(false)
    recognition.start()
    recognitionRef.current = recognition
    setListening(true)
  }

  // ── Submit answer ────────────────────────────────────────────────────────
  const handleSubmitAnswer = async (autoSubmit = false) => {
    if (submitting) return
    const q = interview.questions[currentIndex]
    clearInterval(timerRef.current)
    recognitionRef.current?.stop()
    setListening(false)
    setSubmitting(true)

    const timeTaken = Math.floor((Date.now() - startTimeRef.current) / 1000)
    try {
      await api.post('/candidate/session/answer', {
        question_id: q.question_id,
        answer_text: answer || '(No answer provided)',
        time_taken_seconds: timeTaken,
      })
      wsRef.current?.send(JSON.stringify({ event: 'answer_submitted', question_id: q.question_id }))
      toast.success(`Answer ${autoSubmit ? 'auto-' : ''}submitted!`)
    } catch {}

    setAnswer('')
    startTimeRef.current = Date.now()

    if (currentIndex + 1 < interview.questions.length) {
      setCurrentIndex((i) => i + 1)
      setTimeout(() => {
        speakQuestion(interview.questions[currentIndex + 1]?.text)
        startQuestionTimer()
      }, 300)
    } else {
      handleComplete()
    }
    setSubmitting(false)
  }

  // ── Complete interview ───────────────────────────────────────────────────
  const handleComplete = async () => {
    clearInterval(timerRef.current)
    clearInterval(totalTimerRef.current)
    window.speechSynthesis?.cancel()
    try {
      await api.post('/candidate/session/complete')
    } catch {}
    navigate('/interview/complete')
  }

  // ── Render ───────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!interview) return (
    <div className="min-h-screen flex items-center justify-center text-center px-4">
      <div>
        <div className="text-4xl mb-4">📋</div>
        <h2 className="text-xl font-bold text-white mb-2">No Interview Assigned</h2>
        <p className="text-white/40">Contact your administrator to assign you an interview.</p>
      </div>
    </div>
  )

  const q = interview.questions[currentIndex]
  const progress = ((currentIndex) / interview.questions.length) * 100

  if (!started) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-lg w-full card text-center">
          <div className="text-5xl mb-4">🎯</div>
          <h1 className="text-2xl font-bold text-white mb-2">{interview.title}</h1>
          <p className="text-white/40 mb-6">{interview.job_role} • {interview.difficulty} • {interview.questions.length} questions</p>
          <div className="grid grid-cols-3 gap-3 mb-8">
            {[
              [`${interview.total_time_minutes}`, 'Minutes Total'],
              [`${interview.questions.length}`, 'Questions'],
              [interview.difficulty, 'Difficulty'],
            ].map(([v, l]) => (
              <div key={l} className="bg-white/5 rounded-lg p-3">
                <div className="font-bold text-white capitalize">{v}</div>
                <div className="text-xs text-white/40">{l}</div>
              </div>
            ))}
          </div>
          <div className="text-left bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 mb-6 text-sm text-yellow-300 space-y-1">
            <p className="font-semibold">⚠️ Before you begin:</p>
            <p>• Stay in fullscreen — leaving will trigger a warning</p>
            <p>• Do not switch tabs — 3 violations = auto-submit</p>
            <p>• Each question has its own time limit</p>
          </div>
          <button onClick={handleStart} className="btn-primary w-full py-3 text-base">
            Begin Interview →
          </button>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-white/5 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-white/60">{interview.title}</span>
          <span className="badge-primary">{interview.job_role}</span>
        </div>
        <div className="flex items-center gap-4">
          {tabWarnings > 0 && (
            <div className="flex items-center gap-1.5 text-yellow-400 text-sm">
              <FiAlertTriangle size={14} />
              <span>{tabWarnings}/3 warnings</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-white/60 text-sm">
            <FiClock size={14} />
            <span className={totalTimeLeft < 60 ? 'text-red-400' : ''}>{fmt(totalTimeLeft || 0)}</span>
          </div>
          <span className="text-white/40 text-sm">{currentIndex + 1}/{interview.questions.length}</span>
        </div>
      </header>

      {/* Progress */}
      <div className="h-0.5 bg-white/5">
        <motion.div
          className="h-full bg-brand-500"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Main */}
      <div className="flex-1 max-w-3xl w-full mx-auto px-6 py-10 flex flex-col gap-6">
        {/* AI Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="card border-brand-500/20"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center">
                <span className="text-brand-400 text-xs font-bold">AI</span>
              </div>
              <div>
                <div className="text-xs text-white/40">Question {currentIndex + 1} of {interview.questions.length}</div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${q?.type === 'technical' ? 'badge-primary' : 'badge-warning'}`}>
                    {q?.type}
                  </span>
                  <span className="text-xs text-white/30">Limit: {fmt(q?.time_limit_seconds || 120)}</span>
                </div>
              </div>
              <button
                onClick={() => speakQuestion(q?.text)}
                className="ml-auto p-2 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-colors"
                title="Listen to question"
              >
                <FiVolume2 size={16} className={speaking ? 'text-brand-400 animate-pulse' : ''} />
              </button>
            </div>
            <p className="text-white text-lg leading-relaxed">{q?.text}</p>

            {/* Question timer */}
            <div className="mt-4 flex items-center gap-3">
              <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full rounded-full transition-colors ${timeLeft < 20 ? 'bg-red-500' : 'bg-brand-500'}`}
                  style={{ width: `${(timeLeft / (q?.time_limit_seconds || 120)) * 100}%` }}
                />
              </div>
              <span className={`text-xs font-mono ${timeLeft < 20 ? 'text-red-400' : 'text-white/40'}`}>
                {fmt(timeLeft || 0)}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Answer */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-white/60">Your Answer</label>
            <button
              onClick={toggleMic}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                listening
                  ? 'bg-red-500/20 border border-red-500/40 text-red-400'
                  : 'bg-white/5 border border-white/10 text-white/50 hover:text-white'
              }`}
            >
              {listening ? <><FiMicOff size={13} /> Stop Recording</> : <><FiMic size={13} /> Voice Input</>}
            </button>
          </div>
          <textarea
            className="input resize-none"
            rows={6}
            placeholder="Type your answer here, or use the voice input above..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
          <div className="flex items-center justify-between mt-4">
            <span className="text-xs text-white/20">{answer.length} characters</span>
            <button
              onClick={() => handleSubmitAnswer(false)}
              disabled={submitting}
              className="btn-primary flex items-center gap-2"
            >
              {submitting
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <FiSend size={15} />}
              {currentIndex + 1 === interview.questions.length ? 'Submit & Finish' : 'Next Question'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
