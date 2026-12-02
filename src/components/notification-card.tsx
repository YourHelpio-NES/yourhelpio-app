import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import type { Notification } from '../api/notifications/notifications.api';
import { getRelativeTime } from '../assets/shared/utils/notification.helper';
import { SmallText, TextBody } from '../assets/styles/typography';
import { Button } from './button';
import { COLORS } from '../assets/styles/colors';
import bellIcon from '../assets/images/icons/bell-icon.png';
import graphicIcon from '../assets/images/icons/graphics-icon.png';
import { BREAKPOINTS, media } from '../assets/styles/breakpoints';

const Card = styled.div`
  background: ${COLORS.lighterBg};
  border: 0.5px solid ${COLORS.boxShadow};
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const CardHeader = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
`;

const CardIcon = styled.img`
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin-top: 1px;

  ${media(BREAKPOINTS.sm)} {
    width: 16px;
    height: 16px;
  }
`;

const CardFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
`;

export const NotificationCard = ({
  notification,
  isTeacher,
  isUpdating,
  onMarkRead,
}: {
  notification: Notification;
  isTeacher: boolean;
  isUpdating: boolean;
  onMarkRead: () => void;
}) => {
  const navigate = useNavigate();
  const courseId = notification.payload?.course_id;
  const topicId = notification.payload?.topic_id;
  const coursePath = isTeacher && courseId ? `/teacher/courses/${courseId}` : undefined;
  const topicUrl =
    notification.type === 'TOPIC_READY' && coursePath && topicId
      ? `${coursePath}/topics/details?id=${topicId}`
      : undefined;
  const suggestionsUrl =
    notification.type === 'TOPIC_SUGGESTIONS_READY' && coursePath
      ? `${coursePath}/materials`
      : undefined;

  return (
    <Card>
      <CardHeader>
        <CardIcon
          aria-hidden="true"
          src={notification.type === 'GENERAL' ? bellIcon : graphicIcon}
        />
        <TextBody $medium>{notification.message}</TextBody>
        <SmallText className="ms-auto text-nowrap">
          {getRelativeTime(notification.created_at)}
        </SmallText>
      </CardHeader>

      {(topicUrl || suggestionsUrl || !notification.is_read) && (
        <CardFooter>
          {topicUrl && (
            <Button
              $type="small"
              $bgColor={'transparent'}
              $txtColor={COLORS.accent}
              onClick={() => navigate(topicUrl)}
            >
              <SmallText>Переглянути тему</SmallText>
            </Button>
          )}
          {suggestionsUrl && (
            <Button
              $type="small"
              $bgColor={'transparent'}
              $txtColor={COLORS.accent}
              $brColor={COLORS.accent}
              onClick={() => navigate(suggestionsUrl)}
            >
              <SmallText>Переглянути пропозиції</SmallText>
            </Button>
          )}
          {!notification.is_read && (
            <Button $type="small" disabled={isUpdating} onClick={onMarkRead}>
              <SmallText>Позначити як прочитане</SmallText>
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  );
};
