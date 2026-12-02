import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useId } from 'react';
import styled from 'styled-components';
import { COLORS } from '../assets/styles/colors';
import { authApi } from '../api/auth/auth.api';
import { useAuthStore } from '../store/auth.store';
import { enrolledCoursesKey } from '../assets/shared/hooks/useEnrolledCourses';
import { getErrorMessage } from '../assets/shared/utils/getErrorMessage';
import { CardTitle, TextBody } from '../assets/styles/typography';
import { Button } from './button';
import { hoverBoxShadow } from './blocks';
import { ArrowIcon } from '../assets/images/icons/arrow-icon';

export default function StudentOnboarding() {
  const navigate = useNavigate();

  const titleId = useId();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const login = useAuthStore((state) => state.login);
  const client = useQueryClient();
  const key = ['profile', user?.id] as const;
  const profile = useQuery({
    queryKey: key,
    queryFn: async () => (await authApi.getMe()).data.user,
    enabled: !!user && user.tutorial_completed === undefined,
    retry: false,
    staleTime: 30_000,
  });
  const tutorial = useMutation({
    mutationFn: async () => (await authApi.setTutorial(true)).data.user,
    onSuccess: (updated) => {
      if (token && useAuthStore.getState().accessToken === token) {
        login(token, updated);
        client.setQueryData(key, updated);
        void client.invalidateQueries({ queryKey: enrolledCoursesKey(updated.id) });
      }
    },
  });

  if ((profile.data ?? user)?.tutorial_completed !== false) return null;
  return (
    <OnboardingCard aria-labelledby={titleId}>
      <CardTitle as="h2" id={titleId}>
        Перші кроки в YourHelpio
      </CardTitle>

      <Steps>
        <Step>
          <StepHeading>
            <StepNumber aria-hidden="true">01</StepNumber>
            <TextBody $label>Оберіть курс</TextBody>
          </StepHeading>
          <TextBody>
            Приєднайтеся за кодом викладача або знайдіть курс за своїми інтересами.
          </TextBody>
          <StepActions>
            <Button
              $type={'text'}
              $bgColor={'transparent'}
              $txtColor={COLORS.text}
              onClick={() => navigate('/student/courses/join')}
            >
              <TextBody>Приєднатися за кодом</TextBody>
              <ArrowIcon direction={'right'} />
            </Button>
            <Button
              $type={'small'}
              $bgColor={COLORS.primaryShadow}
              $txtColor={COLORS.primary}
              $brColor={COLORS.primary}
              onClick={() => navigate('/student/courses/find')}
            >
              <TextBody $medium>Підібрати курс</TextBody>
            </Button>
          </StepActions>
        </Step>

        <Step>
          <StepHeading>
            <StepNumber aria-hidden="true">02</StepNumber>
            <TextBody $label>Почніть із теми</TextBody>
          </StepHeading>
          <TextBody>Відкрийте навчальний план, оберіть тему й перейдіть до завдань.</TextBody>
          <StepActions>
            <Button
              $type={'text'}
              $bgColor={'transparent'}
              $txtColor={COLORS.text}
              onClick={() => navigate('/student/study-plan')}
            >
              <TextBody>До навчального плану</TextBody>
              <ArrowIcon direction={'right'} />
            </Button>
          </StepActions>
        </Step>

        <Step>
          <StepHeading>
            <StepNumber aria-hidden="true">03</StepNumber>
            <TextBody $label>Повертайтеся до вивченого</TextBody>
          </StepHeading>
          <TextBody>
            Перевіряйте розклад, щоб вчасно виконувати завдання та повторювати теми.
          </TextBody>
          <StepActions>
            <Button
              $type={'text'}
              $bgColor={'transparent'}
              $txtColor={COLORS.text}
              onClick={() => navigate('/student/study-session')}
            >
              <TextBody>Переглянути розклад</TextBody>
              <ArrowIcon direction={'right'} />
            </Button>
          </StepActions>
        </Step>
      </Steps>

      <Footer>
        {tutorial.error && (
          <TextBody role="alert">
            {getErrorMessage(tutorial.error, 'Не вдалося зберегти стан ознайомлення.')}
          </TextBody>
        )}
        <Button
          $type={'small'}
          $bgColor={'transparent'}
          $txtColor={COLORS.text}
          $brColor={COLORS.text}
          onClick={() => {
            if (!tutorial.isPending) tutorial.mutate();
          }}
        >
          <TextBody>{tutorial.isPending ? 'Зберігаємо…' : 'Завершити ознайомлення'}</TextBody>
        </Button>
      </Footer>
    </OnboardingCard>
  );
}

const OnboardingCard = styled.section`
  width: 100%;
  min-width: 0;
  display: grid;
  gap: 16px;
  padding: 24px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 16px;
  background: ${COLORS.lighterBg};
  ${hoverBoxShadow};

  ${CardTitle} {
    color: ${COLORS.text};
  }
`;

const Steps = styled.ol`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const Step = styled.li`
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 16px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 16px;
  background: ${COLORS.background};
`;

const StepHeading = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const StepNumber = styled.span`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: color-mix(in srgb, ${COLORS.accent} 25%, ${COLORS.lighterBg});
  color: ${COLORS.text};
  border: 1px solid ${COLORS.placeholder};
  font-size: 14px;
  font-weight: 700;
  line-height: 120%;
  font-family: 'Inter';
`;

const StepActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
  margin-top: auto;

  ${Button}:first-of-type {
    padding: 0;
  }
`;

const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid ${COLORS.boxShadow};

  [role='alert'] {
    flex: 1 1 260px;
  }
`;
