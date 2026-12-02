import styled from 'styled-components';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  PanelItemStudentEnum,
  PanelItemTeacherEnum,
  panelStudentItems,
  panelTeacherItems,
} from '../../../assets/shared/constants/panel';
import { CardTitle } from '../../../assets/styles/typography';
import { COLORS } from '../../../assets/styles/colors';
import { BREAKPOINTS, media } from '../../../assets/styles/breakpoints';
import { BurgerIcon } from '../../../assets/images/icons/burger-icon';
import { NotificationIcon } from '../../../assets/images/icons/notification-icon';
import { UserIcon } from '../../../assets/images/icons/user';
import { UserProfileLink } from '../../profile-dropdown';
import { FileIcon } from '../../../assets/images/icons/file-icon';
import { useAuthStore } from '../../../store/auth.store';
import { useNotifications } from '../../../assets/shared/hooks/useNotifications';
import { UserRoleEnum } from '../../../api/auth/auth.type';

export default function Header({
  isBurger,
  setIsCollapsed,
}: {
  isBurger: boolean;
  setIsCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const location = useLocation();
  const isRoleTeacher = location.pathname.includes('teacher');

  const currentPathItem = Object.keys(isRoleTeacher ? panelTeacherItems : panelStudentItems).find(
    (key) => location.pathname.includes(key)
  ) as (PanelItemTeacherEnum | PanelItemStudentEnum) | undefined;

  const user = useAuthStore((state) => state.user!);

  const navigate = useNavigate();
  const { data: notifications } = useNotifications();
  const unreadCount = notifications?.pages[0]?.unread_count ?? 0;
  const notificationPath =
    user.role === UserRoleEnum.TEACHER ? '/teacher/notifications' : '/student/notifications';

  const profilePath = `/${user.role}/profile`;
  const active = currentPathItem
    ? isRoleTeacher
      ? panelTeacherItems[currentPathItem as PanelItemTeacherEnum]
      : panelStudentItems[currentPathItem as PanelItemStudentEnum]
    : location.pathname === profilePath
      ? { name: 'Профіль', icon: UserIcon }
      : location.pathname.includes('notifications')
        ? { name: 'Сповіщення', icon: FileIcon }
        : (isRoleTeacher ? panelTeacherItems : panelStudentItems).dashboard;
  return (
    <HeaderStyle>
      {isBurger && (
        <BurgerButton
          onClick={() => {
            setIsCollapsed((prev) => !prev);
          }}
        >
          <BurgerIcon />
        </BurgerButton>
      )}
      <HeaderTitle>
        {active.icon({ color: COLORS.text })}
        <CardTitle>{active.name}</CardTitle>
      </HeaderTitle>
      <HeaderTitle>
        <IconButton
          type="button"
          aria-label={unreadCount ? `Сповіщення. Непрочитаних: ${unreadCount}` : 'Сповіщення'}
          onClick={() => navigate(notificationPath)}
        >
          <NotificationIcon
            color={location.pathname.includes('notifications') ? COLORS.accent : COLORS.text}
            size={28}
            isItems={unreadCount > 0}
          />
        </IconButton>
        <UserProfileLink
          firstName={user.full_name.trim().split(/\s+/)[0] || 'Профіль'}
          profilePath={profilePath}
        />
      </HeaderTitle>
    </HeaderStyle>
  );
}

const IconButton = styled.button`
  background-color: transparent;
  border: none;
  padding: 0;
`;

const BurgerButton = styled(IconButton)`
  margin: 0;
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
  margin-bottom: 3px;

  &:active {
    transform: translateY(2px) scale(0.98);
  }
`;

const HeaderStyle = styled.header`
  padding: 12px 24px;
  margin-bottom: 40px;
  box-shadow: 0 1px 4px ${COLORS.boxShadow};
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  ${media(BREAKPOINTS.ml)} {
    margin-bottom: 24px;
    padding: 14px 16px;
  }

  ${media(BREAKPOINTS.xs)} {
    position: sticky;
    top: 0;
    z-index: 100;
    background-color: ${COLORS.background};
  }
`;

const HeaderTitle = styled.span`
  display: flex;
  align-items: center;
  gap: 12px;
  svg {
    width: 26px;
    height: 26px;
  }
  h3 {
    color: ${COLORS.text};
  }

  ${media(BREAKPOINTS.xs)} {
    svg {
      width: 22px;
      height: 22px;
    }
  }

  &:first-of-type {
    margin-right: auto;
  }
`;
