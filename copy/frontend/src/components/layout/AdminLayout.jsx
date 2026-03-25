import { useEffect, useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { FiGrid, FiUsers, FiClipboard, FiBarChart2, FiMonitor, FiLogOut, FiZap, FiMenu, FiX } from 'react-icons/fi'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'

const navItems = [
  { to: '/admin/dashboard',  icon: FiGrid,      label: 'Dashboard' },
  { to: '/admin/candidates', icon: FiUsers,     label: 'Candidates' },
  { to: '/admin/interviews', icon: FiClipboard, label: 'Interviews' },
  { to: '/admin/reports',    icon: FiBarChart2, label: 'Reports' },
  { to: '/admin/monitor',    icon: FiMonitor,   label: 'Monitor' },
]

export default function AdminLayout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (sidebarOpen) document.body.classList.add('scroll-lock')
    else document.body.classList.remove('scroll-lock')
    return () => document.body.classList.remove('scroll-lock')
  }, [sidebarOpen])

  const handleLogout = () => {
    logout()
    toast.success('Logged out')
    navigate('/')
  }

  const SidebarContent = ({ onNavClick }) => (
    <>
      {/* Logo */}
      <div className="p-5 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center">
            <FiZap className="text-white" size={15} />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">Interviews Portal</div>
            <div className="text-[10px] text-white/30">Admin Console</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavClick}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="p-4 border-t border-white/5">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-bold shrink-0">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-white truncate">{user?.name}</div>
            <div className="text-[10px] text-white/30">Administrator</div>
          </div>
        </div>
        <button onClick={handleLogout} className="btn-danger w-full text-sm py-2 flex items-center justify-center gap-2">
          <FiLogOut size={14} /> Sign Out
        </button>
      </div>
    </>
  )

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 flex-shrink-0 border-r border-white/5 flex-col bg-[hsl(var(--card))]">
        <SidebarContent onNavClick={() => {}} />
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            {/* Drawer */}
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed inset-y-0 left-0 w-72 flex flex-col bg-[hsl(var(--card))] border-r border-white/5 z-50 md:hidden"
            >
              {/* Close button */}
              <button
                onClick={() => setSidebarOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
              >
                <FiX size={18} />
              </button>
              <SidebarContent onNavClick={() => setSidebarOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Top Bar */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[hsl(var(--card))] shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <FiMenu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center">
              <FiZap className="text-white" size={12} />
            </div>
            <span className="text-sm font-semibold text-white">Admin Console</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-bold">
            {user?.name?.[0]?.toUpperCase()}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>

        {/* Mobile Bottom Nav */}
        <nav className="md:hidden flex border-t border-white/5 bg-[hsl(var(--card))] shrink-0">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center justify-center py-2.5 gap-1 text-[10px] font-medium transition-colors
                ${isActive ? 'text-brand-400' : 'text-white/30 hover:text-white/60'}`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
