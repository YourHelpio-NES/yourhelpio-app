import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../../store/auth.store';
import { UserRoleEnum, type UserRole } from '../../../api/auth/auth.type';
import { authWithInvite, getInviteCode } from '../../../assets/shared/utils/courseInvite';

export default function ProtectedRoute({ role }: { role: UserRole }) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const actualRole = useAuthStore((state) => state.user?.role);
  const { pathname, search } = useLocation();

  if (!accessToken || !actualRole) {
    const code = pathname === '/student/courses/join' ? getInviteCode(search) : '';
    return <Navigate to={authWithInvite('/sign-in', code)} replace />;
  }
  if (actualRole !== role) {
    return <Navigate to={actualRole === UserRoleEnum.TEACHER ? '/teacher' : '/student'} replace />;
  }

  return <Outlet />;
}
