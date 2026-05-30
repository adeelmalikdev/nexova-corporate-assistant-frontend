import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth.js'
import { LoadingSpinner } from '../shared/LoadingSpinner.jsx'

export function ProtectedRoute({ children, requireAdmin = false, requireHrAdmin = false }) {
  const { isAuthenticated, isLoading, user } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 text-gray-100">
        <LoadingSpinner label="Verifying session" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (user?.force_password_change && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }

  if (requireAdmin && user?.role !== 'admin') {
    return <Navigate to="/chat" replace />
  }

  if (requireHrAdmin && !['admin', 'hr_admin'].includes(user?.role)) {
    return <Navigate to="/chat" replace />
  }

  if (children) {
    return children
  }

  return <Outlet />
}