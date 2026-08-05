import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PageLoader from './PageLoader'

export default function ProtectedRoute({ role, children }) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return <PageLoader label="Checking your session…" />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (role && profile?.role !== role) {
    return <Navigate to={profile?.role === 'doctor' ? '/doctor' : profile?.role === 'admin' ? '/admin' : '/dashboard'} replace />
  }

  return children
}
