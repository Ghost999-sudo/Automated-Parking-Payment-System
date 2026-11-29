import { Navigate } from 'react-router-dom';
import { useAuth } from '../authContext';
import { getLandingPath } from '../permissions';

export function RoleLandingRedirect() {
  const { user } = useAuth();

  if (!user) return null;

  return <Navigate to={getLandingPath(user.role)} replace />;
}
