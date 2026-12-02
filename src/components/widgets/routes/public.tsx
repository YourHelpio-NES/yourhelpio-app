import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../../store/auth.store';
import { courseJoinPath, getInviteCode } from '../../../assets/shared/utils/courseInvite';
import { UserRoleEnum } from '../../../api/auth/auth.type';

export default function PublicRoute() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const role = useAuthStore((state) => state.user?.role);

  const { search } = useLocation();
  const code = getInviteCode(search);
  if (accessToken && role) {
    const destination =
      role === UserRoleEnum.TEACHER ? '/teacher' : code ? courseJoinPath(code) : '/student';
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
}
