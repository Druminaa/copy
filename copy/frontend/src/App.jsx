import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'

// Pages
import Landing from '@/pages/Landing'
import CandidateLogin from '@/pages/CandidateLogin'
import AdminLogin from '@/pages/AdminLogin'
import Interview from '@/pages/Interview'
import InterviewComplete from '@/pages/InterviewComplete'
import AdminDashboard from '@/pages/admin/Dashboard'
import AdminCandidates from '@/pages/admin/Candidates'
import AdminInterviews from '@/pages/admin/Interviews'
import AdminReports from '@/pages/admin/Reports'
import AdminMonitor from '@/pages/admin/Monitor'

// Layouts
import AdminLayout from '@/components/layout/AdminLayout'
import ProtectedRoute from '@/components/shared/ProtectedRoute'

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid rgba(255,255,255,0.1)' },
          success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
      <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/candidate/login" element={<CandidateLogin />} />
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Candidate Protected */}
        <Route path="/interview" element={
          <ProtectedRoute role="candidate">
            <Interview />
          </ProtectedRoute>
        } />
        <Route path="/interview/complete" element={
          <ProtectedRoute role="candidate">
            <InterviewComplete />
          </ProtectedRoute>
        } />

        {/* Admin Protected */}
        <Route path="/admin" element={
          <ProtectedRoute role="admin">
            <AdminLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard"   element={<AdminDashboard />} />
          <Route path="candidates"  element={<AdminCandidates />} />
          <Route path="interviews"  element={<AdminInterviews />} />
          <Route path="reports"     element={<AdminReports />} />
          <Route path="monitor"     element={<AdminMonitor />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
