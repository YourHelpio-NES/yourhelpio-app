import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  shift,
  size,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
} from '@floating-ui/react';
import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import styled from 'styled-components';
import { Button } from './button';
import { COLORS } from '../assets/styles/colors';
import { UserIcon } from '../assets/images/icons/user';
import { SmallText, TextBody } from '../assets/styles/typography';
import { basicShadow } from './blocks';
import { ExitIcon } from '../assets/images/icons/exit-icon';
import { Divider } from '../pages/notification';
import { motion } from 'framer-motion';

interface User {
  firstName: string;
  fullName: string;
  email: string;
  role: string;
}

interface UserProfileDropdownProps {
  user: User;
  profilePath: string;
  onLogout: () => void;
}

const DropdownCard = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;

  width: min(280px, calc(100vw - 16px));
  min-width: 0;
  box-sizing: border-box;

  padding: 18px;

  background: ${COLORS.lighterBg};
  border: 0.5px solid ${COLORS.boxShadow};
  border-radius: 14px;

  ${basicShadow};

  overflow-y: auto;
  overflow-x: hidden;
  overflow-wrap: anywhere;
  overscroll-behavior: contain;

  z-index: 200;

  & > * {
    flex-shrink: 0;
    max-width: 100%;
  }

  ${Button} {
    margin-left: auto;
  }
`;

const MotionDropdownCard = motion.create(DropdownCard);

export const UserProfileDropdown = ({ user, onLogout }: UserProfileDropdownProps) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const { refs, floatingStyles, context, isPositioned } = useFloating({
    open: isOpen,
    onOpenChange: setIsOpen,
    placement: 'bottom-end',
    strategy: 'fixed',
    transform: false,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(12),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      size({
        padding: 8,
        apply({ availableWidth, availableHeight, elements }) {
          Object.assign(elements.floating.style, {
            maxWidth: `${Math.max(0, availableWidth)}px`,
            maxHeight: `${Math.max(0, availableHeight)}px`,
          });
        },
      }),
    ],
  });

  const click = useClick(context);
  const dismiss = useDismiss(context);

  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss]);

  return (
    <>
      <Button
        className="gap-2"
        $bgColor={COLORS.lighterBg}
        $iconSize={32}
        $txtColor={COLORS.text}
        $brColor={isPositioned ? COLORS.accent : COLORS.secondary}
        ref={refs.setReference}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        {...getReferenceProps()}
      >
        <UserIcon isCircle circleColor={COLORS.accent} color={COLORS.background} size={32} />
        <TextBody $color={COLORS.text} $label>
          {user.firstName}
        </TextBody>
      </Button>

      <FloatingPortal>
        <MotionDropdownCard
          // eslint-disable-next-line react-hooks/refs
          ref={refs.setFloating}
          style={{
            ...floatingStyles,
            visibility: isOpen && isPositioned ? 'visible' : 'hidden',
          }}
          {...getFloatingProps()}
          initial={false}
          animate={{
            opacity: isOpen ? 1 : 0,
            y: isOpen ? 0 : -6,
          }}
          transition={{
            duration: 0.18,
            ease: 'easeOut',
          }}
        >
          <TextBody $label $color={COLORS.text}>
            {user.fullName}
          </TextBody>
          <TextBody $medium $color={COLORS.secondary}>
            {user.email}
          </TextBody>
          <SmallText>{user.role}</SmallText>

          <Divider />

          <Button
            $type="small"
            $brColor={COLORS.primary}
            $bgColor={COLORS.primary}
            $txtColor={COLORS.lighterBg}
            $iconSize={18}
            onClick={onLogout}
          >
            <ExitIcon color={COLORS.background} size={16} />
            <SmallText>Вихід</SmallText>
          </Button>
        </MotionDropdownCard>
      </FloatingPortal>
    </>
  );
};

type UserProfileLinkProps = {
  firstName: string;
  profilePath: string;
};

const ProfileLink = styled(Button)`
  text-decoration: none;

  &[aria-current='page'] {
    border-color: ${COLORS.accent};
  }

  &:focus-visible {
    outline: 2px solid ${COLORS.accent};
    outline-offset: 2px;
  }
`;

export function UserProfileLink({ firstName, profilePath }: UserProfileLinkProps) {
  return (
    <ProfileLink
      as={NavLink}
      to={profilePath}
      end
      aria-label="Мій профіль"
      className="gap-2"
      $bgColor={COLORS.lighterBg}
      $txtColor={COLORS.text}
      $brColor={COLORS.secondary}
      $iconSize={32}
    >
      <UserIcon isCircle color={COLORS.background} size={32} />
      <TextBody $label>{firstName}</TextBody>
    </ProfileLink>
  );
}
