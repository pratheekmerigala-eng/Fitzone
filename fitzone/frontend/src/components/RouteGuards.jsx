import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageSpinner } from './ui';

// UI-level guard only. The API independently verifies the JWT and role on every request.
export default function Protected({ children, admin = false }) {
  const { session, user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <PageSpinner />;
  if (!session) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (admin && user?.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}
