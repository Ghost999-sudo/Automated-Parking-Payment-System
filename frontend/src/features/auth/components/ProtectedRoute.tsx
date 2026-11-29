import type { UserRole } from '@/lib/auth/roles';
import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../authContext';
import { getLandingPath } from '../permissions';
import { AuthLoadingScreen } from './AuthLoadingScreen';

export interface ProtectedRouteProps {
  allowedRoles?: readonly UserRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { status, user } = useAuth();
  const location = useLocation();
  const roleMismatch = Boolean(allowedRoles && user && !allowedRoles.includes(user.role));

  useEffect(() => {
    if (roleMismatch) {
      toast.error('That page is not available for your role.');
    }
  }, [roleMismatch]);

  if (status === 'loading') {
    return <AuthLoadingScreen />;
  }

  if (status === 'unauthenticated' || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roleMismatch) {
    return <Navigate to={getLandingPath(user.role)} replace />;
  }

  return <Outlet />;
}
