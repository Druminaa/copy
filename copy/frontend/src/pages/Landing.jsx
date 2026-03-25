import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiZap, FiShield, FiBarChart2, FiMic, FiClock, FiBriefcase, FiMenu, FiX } from 'react-icons/fi'

const features = [
  { icon: FiZap,       title: 'AI-Powered Questions',   desc: 'GPT-4 generates role-specific questions tailored to skill level and difficulty.' },
  { icon: FiShield,    title: 'Anti-Cheat System',      desc: 'Fullscreen enforcement, tab-switch detection, and real-time integrity monitoring.' },
  { icon: FiBarChart2, title: 'Smart Analytics',        desc: 'Detailed dashboards with candidate scoring, rankings, and performance trends.' },
  { icon: FiMic,       title: 'Voice Interviews',       desc: 'Speech-to-Text answers and Text-to-Speech question playback for natural flow.' },
  { icon: FiClock,     title: 'Timed Sessions',         desc: 'Per-question and total countdown timers with auto-submission on expiry.' },
  { icon: FiBriefcase, title: 'PDF Reports',            desc: 'Professional downloadable PDF reports with strengths, scores, and AI insights.' },
]

export default function Landing() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  return (
    <div className="min-h-screen bg-[hsl(var(--background))]">
      {/* Nav */}
      <nav className="border-b border-white/5 px-4 md:px-6 py-4 flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white font-bold text-sm">IP</div>
          <span className="font-semibold text-white">Interviews Portal</span>
        </div>
        {/* Desktop links */}
        <div className="hidden sm:flex items-center gap-3">
          <Link to="/candidate/login" className="text-sm text-white/60 hover:text-white transition-colors px-4 py-2">Candidate Login</Link>
          <Link to="/admin/login" className="btn-primary text-sm py-2">Admin Portal →</Link>
        </div>
        {/* Mobile hamburger */}
        <button className="sm:hidden p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors" onClick={() => setMobileMenuOpen(v => !v)}>
          {mobileMenuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
        </button>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="sm:hidden border-b border-white/5 bg-[hsl(var(--card))] px-4 py-3 flex flex-col gap-2">
            <Link to="/candidate/login" onClick={() => setMobileMenuOpen(false)} className="text-sm text-white/60 hover:text-white transition-colors py-2">Candidate Login</Link>
            <Link to="/admin/login" onClick={() => setMobileMenuOpen(false)} className="btn-primary text-sm py-2 text-center">Admin Portal →</Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-14 md:pt-24 pb-12 md:pb-16 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/20 rounded-full px-4 py-1.5 mb-6 md:mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
            <span className="text-brand-400 text-sm font-medium">Powered by GPT-4</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-7xl font-extrabold text-white leading-tight mb-5 md:mb-6">
            The Future of<br />
            <span className="text-gradient">Technical Interviews</span>
          </h1>
          <p className="text-base md:text-lg text-white/50 max-w-2xl mx-auto mb-8 md:mb-10">
            AI conducts, evaluates, and reports. You hire the best.
            A complete interview management platform for modern teams.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link to="/admin/login" className="btn-primary text-sm md:text-base px-6 md:px-8 py-2.5 md:py-3">Get Started as Admin</Link>
            <Link to="/candidate/login" className="btn-secondary text-sm md:text-base px-6 md:px-8 py-2.5 md:py-3">I'm a Candidate</Link>
          </div>
        </motion.div>

        {/* Floating stats */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="grid grid-cols-3 gap-4 max-w-lg mx-auto mt-16"
        >
          {[['98%', 'Accuracy'], ['3x', 'Faster Hiring'], ['10k+', 'Interviews Run']].map(([val, label]) => (
            <div key={label} className="glass rounded-xl p-4">
              <div className="text-2xl font-bold text-gradient">{val}</div>
              <div className="text-xs text-white/40 mt-1">{label}</div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Features */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-14 md:py-20">
        <div className="text-center mb-10 md:mb-14">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">Everything you need</h2>
          <p className="text-white/40">Enterprise-grade features, beautifully simple to use.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="card hover:border-brand-500/30 hover:glow-brand transition-all duration-300 group"
            >
              <div className="w-10 h-10 rounded-lg bg-brand-500/15 flex items-center justify-center mb-4 group-hover:bg-brand-500/25 transition-colors">
                <f.icon className="text-brand-400" size={20} />
              </div>
              <h3 className="font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-white/40 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="max-w-3xl mx-auto px-6 pb-24 text-center">
        <div className="card border-brand-500/20 glow-brand">
          <h2 className="text-2xl font-bold text-white mb-3">Ready to transform your hiring?</h2>
          <p className="text-white/40 mb-6 text-sm">Set up your first AI interview in under 5 minutes.</p>
          <Link to="/admin/login" className="btn-primary px-10 py-3">
            Start Free Today →
          </Link>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-white/5 py-8 text-center text-white/20 text-sm">
        © 2026 Interviews Portal. Built with AI.
      </div>
    </div>
  )
}
