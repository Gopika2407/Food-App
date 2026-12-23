import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../ui/LoadingSpinner';

export function getDashboardHomeByRole(role) {
  switch (role) {
    case 'donor':
      return '/donor';
    case 'receiver':
      return '/receiver';
    case 'volunteer':
      return '/volunteer';
    case 'admin':
      return '/admin';
    default:
      return '/login';
  }
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const { loading, isAuthenticated, role } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const target = getDashboardHomeByRole(role);
    return <Navigate to={target} replace />;
  }

  return children;
}
