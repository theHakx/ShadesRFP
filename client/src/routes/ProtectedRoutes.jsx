import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export default function ProtectedRoute({ roles = [] }) {
  const { user, loading } = useAuth()

  if (loading) return null // or a spinner
  if (!user) return <Navigate to="/login" replace />

  if (roles.length > 0) {
    const has = (user.roles || []).some((r) => roles.includes(r))
    if (!has) return <Navigate to="/" replace />
  }

  return <Outlet />
}