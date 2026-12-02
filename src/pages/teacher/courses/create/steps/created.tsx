import { useParams, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { courseJoinPath } from '../../../../../assets/shared/utils/courseInvite';
import { ToastTypeEnum } from '../../../../../assets/shared/constants/custom-toast';
import { COLORS } from '../../../../../assets/styles/colors';
import { CardTitle, TextBody } from '../../../../../assets/styles/typography';
import { BasicBlock } from '../../../../../components/blocks';
import { Button } from '../../../../../components/button';
import showToast from '../../../../../components/toast/show';
import AppLayout from '../../../../../components/widgets/app/layout';

interface LocationState {
  inviteCode: string;
  courseTitle: string;
  topicWarning?: string;
}

export default function CourseCreatedPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState | null;

  if (!state?.inviteCode) {
    return <Navigate to={`/teacher/courses/${id}`} replace />;
  }

  const handleCopy = async (value: string, message: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(ToastTypeEnum.SUCCESS, 'Скопійовано', message);
    } catch {
      showToast(ToastTypeEnum.ERROR, 'Не вдалося скопіювати');
    }
  };
  const inviteUrl = new URL(courseJoinPath(state.inviteCode), window.location.origin).href;

  return (
    <AppLayout>
      <BasicBlock $gap={24} className="align-items-center">
        <CardTitle>Курс «{state.courseTitle}» створено!</CardTitle>
        <TextBody>
          Поділіться цим кодом зі студентами, щоб вони могли приєднатися до курсу:
        </TextBody>

        <BasicBlock
          $bgColor={COLORS.lighterBg}
          $gap={12}
          className="align-items-center"
          style={{ padding: 24, borderRadius: 16 }}
        >
          <CardTitle style={{ letterSpacing: 4 }}>{state.inviteCode}</CardTitle>
          <Button
            type="button"
            onClick={() => void handleCopy(state.inviteCode, 'Код запрошення скопійовано')}
          >
            <TextBody $medium>Скопіювати код</TextBody>
          </Button>
          <Button
            type="button"
            onClick={() => void handleCopy(inviteUrl, 'Посилання на курс скопійовано')}
          >
            <TextBody $medium>Скопіювати посилання</TextBody>
          </Button>
        </BasicBlock>

        {state.topicWarning && (
          <div role="alert" className="d-flex flex-column align-items-center gap-2">
            <TextBody>Курс збережено. {state.topicWarning} Перевірте список тем курсу.</TextBody>
            <Button type="button" onClick={() => navigate(`/teacher/courses/${id}/topics`)}>
              <TextBody $medium>Переглянути теми курсу</TextBody>
            </Button>
          </div>
        )}
        <Button type="button" onClick={() => navigate(`/teacher/courses/${id}/materials`)}>
          <TextBody $medium>Завантажити матеріали</TextBody>
        </Button>

        <Button
          $bgColor="transparent"
          $txtColor={COLORS.accent}
          $brWidth="2"
          onClick={() => navigate(`/teacher/courses/${id}/overview`)}
        >
          <TextBody $medium>Перейти до курсу</TextBody>
        </Button>
      </BasicBlock>
    </AppLayout>
  );
}
