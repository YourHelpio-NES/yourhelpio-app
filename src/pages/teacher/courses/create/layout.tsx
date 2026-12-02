import { useQueryClient } from '@tanstack/react-query';
import { teacherCoursesKey } from '../../../../assets/shared/hooks/useTeacherDashboard';
import { useAuthStore } from '../../../../store/auth.store';
import { Outlet, useNavigate } from 'react-router-dom';
import { STEPS_CREATE_COURSE } from '../../../../assets/shared/create-steps/steps-route';
import { StepStatusEnum, type StepCreating } from '../../../../assets/shared/create-steps/type';
import { useEffect, useState } from 'react';
import { Stepper } from '../../../../components/stepper';
import AppLayout from '../../../../components/widgets/app/layout';
import { CardTitle, SubTitle, TextBody } from '../../../../assets/styles/typography';
import { BasicBlock } from '../../../../components/blocks';
import { COLORS } from '../../../../assets/styles/colors';
import { Button } from '../../../../components/button';
import { useCourseCreate } from '../../../../assets/shared/hooks/useCourseCreate';
import styled from 'styled-components';
import { BREAKPOINTS, media } from '../../../../assets/styles/breakpoints';
import { coursesApi } from '../../../../api/courses/courses.api';
import { ToastTypeEnum } from '../../../../assets/shared/constants/custom-toast';
import { getErrorMessage } from '../../../../assets/shared/utils/getErrorMessage';
import showToast from '../../../../components/toast/show';

export default function CourseCreateLayout() {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const { formData, isStepValid, resetForm } = useCourseCreate();

  const currentStepItem = STEPS_CREATE_COURSE[currentStep];
  const isLast = currentStep === STEPS_CREATE_COURSE.length - 1;
  const canProceed = isStepValid(currentStep);

  const steps = STEPS_CREATE_COURSE.map((s, i) => ({
    ...s,
    status:
      i < currentStep
        ? StepStatusEnum.DONE
        : i === currentStep
          ? StepStatusEnum.ACTIVE
          : StepStatusEnum.PENDING,
  })) satisfies StepCreating[];

  useEffect(() => {
    navigate(`/teacher/courses/create/${currentStepItem.path}`);
  }, [currentStepItem, navigate]);

  const handleCreateCourse = async () => {
    const title = formData.title?.trim();
    if (!title || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const {
        data: { course },
      } = await coursesApi.createCourse({
        title,
        description: formData.description || undefined,
      });
      let topicWarning: string | undefined;
      try {
        for (const topic of formData.topicIds ?? []) {
          await coursesApi.createTopic(course.id, { title: topic.name });
        }
      } catch (error) {
        topicWarning = getErrorMessage(error, 'Не вдалося додати всі теми.');
      }

      void queryClient.invalidateQueries({ queryKey: teacherCoursesKey(userId) });
      resetForm();
      navigate(`/teacher/courses/${course.id}/created`, {
        state: { inviteCode: course.invite_code, courseTitle: course.title, topicWarning },
        replace: true,
      });
    } catch (err: unknown) {
      showToast(ToastTypeEnum.ERROR, 'Помилка', getErrorMessage(err, 'Не вдалося створити курс'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    if (!canProceed) return;
    if (isLast) {
      void handleCreateCourse();
      return;
    }
    setCurrentStep((s) => s + 1);
  };

  const handleBack = () => setCurrentStep((s) => s - 1);

  return (
    <AppLayout>
      <span className="d-flex flex-column gap-2 pb-2">
        <SubTitle>Створення курсу</SubTitle>
        <CardTitle className="pt-2" style={{ color: COLORS.accent }}>
          {currentStepItem.title}
        </CardTitle>
        <TextBody>{currentStepItem.subTitle}</TextBody>
      </span>
      <StepperBlock $direction="row" $gap={44}>
        <aside style={{ width: 300, flexShrink: 0 }}>
          <Stepper steps={steps} />
        </aside>
        <main className="d-flex flex-column align-items-end gap-3 flex-grow-1">
          <Outlet />
          <span
            className={`d-flex ${currentStep === 0 ? 'justify-content-end' : 'justify-content-between'} w-100`}
          >
            {currentStep !== 0 && (
              <Button
                $bgColor="transparent"
                $txtColor={COLORS.accent}
                $brWidth="2"
                onClick={handleBack}
                disabled={isSubmitting}
              >
                <TextBody $medium>Назад</TextBody>
              </Button>
            )}

            <Button
              $brWidth="2"
              onClick={handleNext}
              disabled={!canProceed || isSubmitting}
              style={{
                opacity: canProceed ? 1 : 0.45,
                cursor: canProceed ? 'pointer' : 'not-allowed',
              }}
              title={!canProceed ? "Заповніть обов'язкові поля" : undefined}
            >
              <TextBody $medium>
                {isSubmitting ? 'Створюємо...' : isLast ? 'Створити курс' : 'Продовжити'}
              </TextBody>
            </Button>
          </span>
        </main>
      </StepperBlock>
    </AppLayout>
  );
}

const StepperBlock = styled(BasicBlock)`
  ${media(BREAKPOINTS.md)} {
    gap: 32px;
  }
  ${media(812)} {
    flex-direction: column;
    gap: 16px;
  }
`;
