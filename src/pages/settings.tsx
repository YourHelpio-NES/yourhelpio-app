import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth/auth.api';
import { UserRoleEnum } from '../api/auth/auth.type';
import { enrolledCoursesKey } from '../assets/shared/hooks/useEnrolledCourses';
import { getErrorMessage } from '../assets/shared/utils/getErrorMessage';
import { TextBody } from '../assets/styles/typography';
import { BasicBlock } from '../components/blocks';
import { Button } from '../components/button';
import AppLayout from '../components/widgets/app/layout';
import { useAccountProfile } from '../assets/shared/hooks/useAccountProfile';
import { usePreferences } from '../store/preferences.store';
import { BrashIcon } from '../assets/images/icons/brash-icon';
import lightTheme from '../assets/images/light-theme.png';
import darkTheme from '../assets/images/dark-theme.png';
import styled from 'styled-components';
import { COLORS } from '../assets/styles/colors';
import SettingsItem from '../components/settings-item';
import { LangIcon } from '../assets/images/icons/lang-icon';
import { BookOpenIcon } from '../assets/images/icons/book-open-icon';

export default function SettingsPage() {
  const client = useQueryClient();
  const { theme, setTheme, language, setLanguage } = usePreferences();
  const { profile, currentUser, applyUser } = useAccountProfile();

  const tutorial = useMutation({
    mutationFn: async (completed: boolean) => (await authApi.setTutorial(completed)).data.user,
    onSuccess: async (updated) => {
      applyUser(updated);
      await client.invalidateQueries({ queryKey: enrolledCoursesKey(currentUser?.id) });
    },
  });

  return (
    <AppLayout>
      <BasicBlock width="100%" $gap={24} className="align-items-start">
        <TextBody $medium>Керуйте персональними параметрами та поведінкою системи</TextBody>
        <SettingsItem
          icon={<BrashIcon />}
          title="Тема оформлення"
          description="Налаштуйте зовнішній вигляд інтерфейсу"
        >
          <SettingsOptions>
            <ThemeOption
              type="button"
              $isActive={theme === 'light'}
              aria-label="Світла тема"
              aria-pressed={theme === 'light'}
              onClick={() => setTheme('light')}
            >
              <img src={lightTheme} alt="Світла тема" />
            </ThemeOption>

            <ThemeOption
              type="button"
              $isActive={theme === 'dark'}
              aria-label="Темна тема"
              aria-pressed={theme === 'dark'}
              onClick={() => setTheme('dark')}
            >
              <img src={darkTheme} alt="Темна тема" />
            </ThemeOption>
          </SettingsOptions>
        </SettingsItem>
        {profile.error && (
          <TextBody role="alert">
            {getErrorMessage(profile.error, 'Не вдалося завантажити профіль.')}
          </TextBody>
        )}
        <SettingsItem
          icon={<LangIcon />}
          title="Мова інтерфейсу"
          description="Оберіть основну мову для роботи із системою"
        >
          <SettingsOptions>
            <Button
              type="button"
              $bgColor={language === 'uk' ? COLORS.primary : 'transparent'}
              $txtColor={language === 'uk' ? COLORS.lighterBg : COLORS.primary}
              $brColor={language === 'uk' ? COLORS.lighterBg : COLORS.primary}
              aria-pressed={language === 'uk'}
              onClick={() => setLanguage('uk')}
            >
              <TextBody>Українська</TextBody>
            </Button>

            <Button
              type="button"
              $bgColor={language === 'en' ? COLORS.primary : 'transparent'}
              $txtColor={language === 'en' ? COLORS.lighterBg : COLORS.primary}
              $brColor={language === 'en' ? COLORS.lighterBg : COLORS.primary}
              aria-pressed={language === 'en'}
              onClick={() => setLanguage('en')}
            >
              <TextBody>English</TextBody>
            </Button>
          </SettingsOptions>
        </SettingsItem>

        {currentUser?.role === UserRoleEnum.STUDENT && (
          <>
            <SettingsItem
              icon={<BookOpenIcon />}
              title="Ознайомлення з платформою"
              description={
                currentUser.tutorial_completed
                  ? 'Повторно перегляньте перші кроки роботи з YourHelpio'
                  : 'Ознайомлення з можливостями платформи ще не завершено'
              }
            >
              <Button
                type="button"
                $type="large"
                $bgColor="transparent"
                $brColor={COLORS.primary}
                $txtColor={COLORS.primary}
                disabled={tutorial.isPending}
                onClick={() => tutorial.mutate(!currentUser.tutorial_completed)}
              >
                <TextBody>
                  {currentUser.tutorial_completed ? 'Почати повторно' : 'Завершити ознайомлення'}
                </TextBody>
              </Button>
            </SettingsItem>

            {tutorial.error && (
              <TextBody role="alert" $color={COLORS.status.error}>
                {getErrorMessage(tutorial.error, 'Не вдалося зберегти стан ознайомлення.')}
              </TextBody>
            )}
          </>
        )}
      </BasicBlock>
    </AppLayout>
  );
}

const SettingsOptions = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  width: 324px;
  max-width: 100%;
  min-width: 0;

  @media (max-width: 650px) {
    width: 100%;
    gap: 12px;
  }
`;

const ThemeOption = styled.button<{ $isActive: boolean }>`
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;

  padding: 0;
  border-radius: 12px;
  border: 3px solid ${({ $isActive }) => ($isActive ? COLORS.primary : COLORS.secondary)};

  background: transparent;
  overflow: hidden;
  cursor: pointer;

  transition:
    border-color 0.2s ease,
    opacity 0.2s ease;

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &::after {
    content: '';
    position: absolute;
    bottom: 6px;
    left: 6px;

    width: 16px;
    height: 16px;
    box-sizing: border-box;

    border: 3px solid ${COLORS.primary};
    border-radius: 50%;
    background-color: ${COLORS.lighterBg};

    opacity: ${({ $isActive }) => ($isActive ? 1 : 0)};
    transition: opacity 0.2s ease;
  }

  &:hover {
    border-color: ${COLORS.primary};
    opacity: 0.9;
  }

  &:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 3px;
  }
`;
