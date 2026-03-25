import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

export default function ProtectedRoute({ children, role }) {
  const { isAuthenticated, role: userRole } = useAuthStore()

  if (!isAuthenticated()) {
    return <Navigate to={role === 'admin' ? '/admin/login' : '/candidate/login'} replace />
  }
  if (role && userRole !== role) {
    return <Navigate to="/" replace />
  }
  return children
}
