import { useMemo, useState } from 'react';
import AppLayout from '../components/widgets/app/layout';
import {
  NOTIFICATION_FILTERS,
  type NotificationFilter,
} from '../assets/shared/constants/notification';
import { filterNotifications, groupByDate } from '../assets/shared/utils/notification.helper';
import { SmallText, TextBody } from '../assets/styles/typography';
import { Button } from '../components/button';
import { COLORS } from '../assets/styles/colors';
import styled from 'styled-components';
import { NotificationCard } from '../components/notification-card';
import { BasicBlock } from '../components/blocks';
import { BREAKPOINTS, media } from '../assets/styles/breakpoints';
import {
  useMarkNotificationsRead,
  useNotifications,
} from '../assets/shared/hooks/useNotifications';
import { UserRoleEnum } from '../api/auth/auth.type';
import { useAuthStore } from '../store/auth.store';

export default function NotificationPage() {
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all');

  const {
    data,
    isPending,
    isError,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useNotifications();
  const { mutate: markRead, isPending: isUpdating } = useMarkNotificationsRead();
  const isTeacher = useAuthStore((state) => state.user?.role === UserRoleEnum.TEACHER);
  const unreadCount = data?.pages[0]?.unread_count ?? 0;

  const groups = useMemo(() => {
    const items = data?.pages.flatMap((page) => page.notifications) ?? [];
    const uniqueItems = Array.from(new Map(items.map((item) => [item.id, item])).values());
    return groupByDate(filterNotifications(uniqueItems, activeFilter));
  }, [data, activeFilter]);

  return (
    <AppLayout>
      <span className="d-flex flex-wrap gap-1">
        {NOTIFICATION_FILTERS.map((item, key) => (
          <Button
            $bgColor={activeFilter === item.value ? COLORS.secondary : 'transparent'}
            $txtColor={activeFilter === item.value ? COLORS.lighterBg : COLORS.text}
            $brColor={activeFilter === item.value ? COLORS.secondary : COLORS.text}
            width="auto"
            $type={'small'}
            key={key}
            onClick={() => setActiveFilter(item.value)}
          >
            <SmallText>{item.label}</SmallText>
          </Button>
        ))}
        {unreadCount > 0 && (
          <Button
            $type="small"
            $bgColor={COLORS.primary}
            $brColor={COLORS.primary}
            $brRadius={'12'}
            disabled={isUpdating || isFetching}
            onClick={() => markRead('all')}
          >
            <SmallText>Позначити всі як прочитані</SmallText>
          </Button>
        )}
      </span>

      {isPending && <TextBody>Завантажуємо сповіщення...</TextBody>}
      {isError && (
        <span className="d-flex flex-wrap align-items-center gap-2" role="alert">
          <TextBody>Не вдалося завантажити сповіщення</TextBody>
          <Button $type="small" disabled={isFetching} onClick={() => void refetch()}>
            <SmallText>Спробувати ще раз</SmallText>
          </Button>
        </span>
      )}
      {!isPending && !isError && !groups.length && (
        <TextBody>
          {hasNextPage ? 'На завантажених сторінках збігів немає' : 'Немає сповіщень'}
        </TextBody>
      )}
      <BasicBlock>
        {groups.map((group, i) => (
          <div key={group.dateLabel}>
            {i > 0 && <Divider />}
            <Group>
              <TextBody
                $medium
                $color={
                  group.dateLabel === 'Сьогодні'
                    ? COLORS.accent
                    : group.dateLabel === 'Вчора'
                      ? COLORS.primary
                      : COLORS.secondary
                }
              >
                {group.dateLabel}
              </TextBody>
              <CardsGrid>
                {group.items.map((n) => (
                  <NotificationCard
                    key={n.id}
                    notification={n}
                    isTeacher={isTeacher}
                    isUpdating={isUpdating || isFetching}
                    onMarkRead={() => markRead(n.id)}
                  />
                ))}
              </CardsGrid>
            </Group>
          </div>
        ))}
      </BasicBlock>
      {hasNextPage && (
        <Button
          $type="small"
          disabled={isFetching || isUpdating}
          onClick={() => void fetchNextPage()}
        >
          <SmallText>{isFetchingNextPage ? 'Завантажуємо...' : 'Показати ще'}</SmallText>
        </Button>
      )}
    </AppLayout>
  );
}

const Group = styled.div`
  margin-bottom: 1rem;
`;

export const Divider = styled.div`
  height: 0.5px;
  background: ${COLORS.boxShadow};
  width: 100%;
  margin-bottom: 1rem;
`;

const CardsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(25%, 1fr));
  gap: 12px;
  margin-top: 8px;

  ${media(BREAKPOINTS.ml)} {
    grid-template-columns: repeat(auto-fill, minmax(49%, 1fr));
  }

  ${media(BREAKPOINTS.sm)} {
    grid-template-columns: repeat(auto-fill, minmax(100%, 1fr));
  }
`;
