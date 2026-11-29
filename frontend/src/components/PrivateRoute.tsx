import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * Wraps private routes. Redirects to /login when the user is not authenticated.
 * Shows nothing while the initial token verification is in flight.
 */
export default function PrivateRoute() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
