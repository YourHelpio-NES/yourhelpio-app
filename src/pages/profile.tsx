import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { authApi } from '../api/auth/auth.api';
import { UserRoleEnum } from '../api/auth/auth.type';
import { useAccountProfile } from '../assets/shared/hooks/useAccountProfile';
import { useActivityStats } from '../assets/shared/hooks/useActivityStats';
import { useEnrolledCourses } from '../assets/shared/hooks/useEnrolledCourses';
import { useTeacherCourses } from '../assets/shared/hooks/useTeacherDashboard';
import { getErrorMessage } from '../assets/shared/utils/getErrorMessage';
import { COLORS } from '../assets/styles/colors';
import { CardTitle, SmallText, SubTitle, TextBody } from '../assets/styles/typography';
import { Button } from '../components/button';
import AppLayout from '../components/widgets/app/layout';
import { CopyCell } from '../assets/shared/utils/table/student';
import Input from '../components/input';
import { InputTypeEnum } from '../assets/shared/constants/input';
import { ToastTypeEnum } from '../assets/shared/constants/custom-toast';
import showToast from '../components/toast/show';
import { ExitIcon } from '../assets/images/icons/exit-icon';
import { useAuthStore } from '../store/auth.store';

interface PasswordFields {
  current: string;
  next: string;
  confirm: string;
}

type PasswordErrors = Partial<Record<keyof PasswordFields, string>>;

const initialPasswordFields: PasswordFields = {
  current: '',
  next: '',
  confirm: '',
};

export default function ProfilePage() {
  const { profile, currentUser, applyUser } = useAccountProfile();
  const [nameDraft, setNameDraft] = useState<string | null>(null);

  const [passwordFields, setPasswordFields] = useState<PasswordFields>(initialPasswordFields);

  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({});

  const logout = useAuthStore((state) => state.logout);

  const password = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => {
      setPasswordFields(initialPasswordFields);
      setPasswordErrors({});
    },
  });

  const update = useMutation({
    mutationFn: async (name: string) => (await authApi.updateMe(name)).data.user,

    onSuccess: (user) => {
      applyUser(user);
      setNameDraft(null);
    },
  });

  const fullName = nameDraft ?? currentUser?.full_name ?? '';
  const normalizedName = fullName.trim();

  const isNameChanged = normalizedName !== (currentUser?.full_name ?? '');

  const nameError =
    nameDraft === null
      ? ''
      : !normalizedName
        ? 'Введіть ім’я та прізвище'
        : normalizedName.length > 200
          ? 'Максимальна довжина – 200 символів'
          : '';

  const canUpdateProfile =
    !!currentUser && !nameError && !!normalizedName && isNameChanged && !update.isPending;

  const handleNameChange = (value: string) => {
    if (update.isPending) return;

    setNameDraft(value);

    if (update.isSuccess || update.isError) {
      update.reset();
    }
  };

  const submitProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canUpdateProfile) return;

    update.mutate(normalizedName);

    if (update.error) {
      showToast(
        ToastTypeEnum.ERROR,
        'Помилка',
        getErrorMessage(update.error, 'Не вдалося зберегти профіль')
      );
      return;
    }

    if (update.isSuccess) {
      showToast(ToastTypeEnum.SUCCESS, 'Успіх', 'Зміни профілю успішно збережено');
      return;
    }
  };

  const handlePasswordChange = (field: keyof PasswordFields, value: string) => {
    if (password.isPending) return;

    setPasswordFields((prev) => ({
      ...prev,
      [field]: value,
    }));

    setPasswordErrors((prev) => ({
      ...prev,
      [field]: undefined,
      ...(field === 'next' ? { confirm: undefined } : {}),
      ...(field === 'current' ? { next: undefined } : {}),
    }));

    if (password.isError || password.isSuccess) {
      password.reset();
    }
  };

  const changePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password.isPending) return;

    const { current, next, confirm } = passwordFields;
    const errors: PasswordErrors = {};

    password.reset();

    if (!current) {
      errors.current = 'Введіть поточний пароль.';
    }

    if (!next) {
      errors.next = 'Введіть новий пароль.';
    } else if (next.length < 6) {
      errors.next = 'Пароль має містити щонайменше 6 символів.';
    } else if (current === next) {
      errors.next = 'Новий пароль має відрізнятися від поточного.';
    }

    if (!confirm) {
      errors.confirm = 'Підтвердьте новий пароль.';
    } else if (next !== confirm) {
      errors.confirm = 'Паролі не збігаються.';
    }

    setPasswordErrors(errors);

    if (Object.keys(errors).length > 0) return;

    password.mutate({
      current_password: current,
      new_password: next,
    });
  };

  const canChangePassword =
    !!passwordFields.current &&
    !!passwordFields.next &&
    !!passwordFields.confirm &&
    !password.isPending;

  if (!currentUser) return null;

  const isTeacher = currentUser.role === UserRoleEnum.TEACHER;

  function getInitials(fullName: string) {
    const initials = fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => Array.from(word)[0])
      .join('');

    return initials.toLocaleUpperCase('uk-UA') || '?';
  }

  return (
    <AppLayout>
      <ProfileContent>
        <ProfileHeaderCard>
          <ProfileIdentity>
            <ProfileAvatar aria-hidden="true">{getInitials(currentUser.full_name)}</ProfileAvatar>

            <div className="d-flex flex-column gap-1">
              <CardTitle>{currentUser.full_name}</CardTitle>

              <CopyCell value={currentUser.email} />

              <SmallText $medium $color={COLORS.primary}>
                {isTeacher ? 'Викладач' : 'Студент'}
              </SmallText>
            </div>
          </ProfileIdentity>

          <Button
            type="button"
            $type="large"
            width="auto"
            $brRadius={'12'}
            $brColor={COLORS.primary}
            $bgColor={COLORS.primaryShadow}
            $txtColor={COLORS.text}
            onClick={logout}
          >
            <ExitIcon color="currentColor" size={18} />
            <TextBody $medium>Вийти</TextBody>
          </Button>
        </ProfileHeaderCard>

        {profile.error && (
          <TextBody role="alert">
            {getErrorMessage(profile.error, 'Не вдалося завантажити профіль.')}
          </TextBody>
        )}

        <ProfileCard>
          <CardTitle>{isTeacher ? 'Курси та зарахування' : 'Навчальна активність'}</CardTitle>
          {isTeacher ? <TeacherStats /> : <StudentStats />}
        </ProfileCard>

        <ProfileGrid>
          <ProfileCard>
            <form onSubmit={submitProfile} className="d-flex flex-column gap-2 w-100">
              <CardTitle>Особисті дані</CardTitle>
              <TextBody>Керуйте особистою інформацією вашого облікового запису</TextBody>
              <fieldset
                disabled={update.isPending}
                className="d-flex flex-column align-items-start gap-3 w-100 p-0 m-0 border-0"
              >
                <Input
                  type={InputTypeEnum.TEXT}
                  value={fullName}
                  setValue={(value) => handleNameChange(String(value ?? ''))}
                  label="Ім’я та прізвище"
                  placeholder="Введіть ім’я та прізвище"
                  errorText={nameError}
                />

                <span className="w-100 ">
                  <Input
                    type={InputTypeEnum.EMAIL}
                    value={currentUser.email}
                    setValue={() => {}}
                    label="Електронна пошта"
                    placeholder="Введіть ім’я та прізвище"
                  />
                  <SmallText>Недоступна для редагування</SmallText>
                </span>

                <Button
                  type="submit"
                  $type="large"
                  width="auto"
                  $bgColor={COLORS.accent}
                  $brColor={COLORS.accent}
                  $txtColor={COLORS.background}
                  disabled={!canUpdateProfile}
                >
                  <TextBody $medium>
                    {update.isPending ? 'Зберігаємо…' : 'Зберегти профіль'}
                  </TextBody>
                </Button>
              </fieldset>
            </form>
          </ProfileCard>

          <ProfileCard>
            <form onSubmit={changePassword} className="d-flex flex-column gap-2 w-100">
              <CardTitle>Зміна пароля</CardTitle>

              <TextBody>Оновіть пароль для захисту вашого облікового запису.</TextBody>

              <fieldset
                disabled={password.isPending}
                className="d-flex flex-column align-items-start gap-3 w-100 p-0 m-0 border-0"
              >
                <Input
                  type={InputTypeEnum.PASSWORD}
                  value={passwordFields.current}
                  setValue={(value) => handlePasswordChange('current', String(value ?? ''))}
                  label="Поточний пароль"
                  placeholder="Введіть поточний пароль"
                  errorText={passwordErrors.current ?? ''}
                />

                <Input
                  type={InputTypeEnum.PASSWORD}
                  value={passwordFields.next}
                  setValue={(value) => handlePasswordChange('next', String(value ?? ''))}
                  label="Новий пароль"
                  placeholder="Введіть новий пароль"
                  errorText={passwordErrors.next ?? ''}
                />

                <Input
                  type={InputTypeEnum.PASSWORD}
                  value={passwordFields.confirm}
                  setValue={(value) => handlePasswordChange('confirm', String(value ?? ''))}
                  label="Підтвердьте новий пароль"
                  placeholder="Повторіть новий пароль"
                  errorText={passwordErrors.confirm ?? ''}
                />

                <Button
                  type="submit"
                  $type="large"
                  width="auto"
                  className="align-items-start"
                  $bgColor={COLORS.primary}
                  $brColor={COLORS.primary}
                  $txtColor={COLORS.background}
                  disabled={!canChangePassword}
                >
                  <TextBody $medium>
                    {password.isPending ? 'Змінюємо пароль…' : 'Змінити пароль'}
                  </TextBody>
                </Button>
              </fieldset>

              {password.error && (
                <SmallText role="alert" style={{ color: COLORS.status.error }}>
                  {getErrorMessage(password.error, 'Не вдалося змінити пароль.')}
                </SmallText>
              )}

              {password.isSuccess && (
                <SmallText role="status" style={{ color: COLORS.status.success }}>
                  Пароль успішно змінено.
                </SmallText>
              )}
            </form>
          </ProfileCard>
        </ProfileGrid>
      </ProfileContent>
    </AppLayout>
  );
}

const ProfileAvatar = styled(CardTitle)`
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  width: 64px;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid ${COLORS.accent};
  background: color-mix(in srgb, ${COLORS.accent} 18%, ${COLORS.lighterBg});
  color: ${COLORS.text};
  font-weight: 700;
  padding-left: 2px;
  letter-spacing: 0.04em;
  user-select: none;
`;

function StudentStats() {
  const { courses, isLoading: coursesLoading, error: coursesError } = useEnrolledCourses();
  const { stats, isLoading: activityLoading } = useActivityStats();
  const navigate = useNavigate();

  return (
    <>
      <StatsList
        items={[
          { label: 'Мої курси', value: coursesLoading || coursesError ? null : courses.length },
          { label: 'Днів навчання поспіль', value: stats?.streak },
          { label: 'Надані відповіді', value: stats?.total_answers },
          {
            label: 'Правильні відповіді',
            value: stats?.accuracy_pct == null ? null : `${stats.accuracy_pct}%`,
          },
        ]}
      />
      {(coursesLoading || activityLoading) && (
        <SmallText role="status">Завантажуємо статистику…</SmallText>
      )}
      <Button
        type="button"
        $type="text"
        width="auto"
        $bgColor={'transparent'}
        $txtColor={COLORS.accent}
        className="py-2 align-items-start justify-content-start"
        onClick={() =>
          coursesError && !(!activityLoading && !stats) && navigate(`/student/study-plan`)
        }
      >
        <TextBody $underline $medium>
          {coursesError
            ? 'Не вдалося завантажити курси'
            : !activityLoading && !stats
              ? 'Статистика активності недоступна'
              : 'До навчального плану'}
        </TextBody>
      </Button>
      {coursesError && <SmallText role="alert">Не вдалося завантажити курси.</SmallText>}
      {!activityLoading && !stats && <SmallText>Статистика активності недоступна.</SmallText>}
    </>
  );
}

function TeacherStats() {
  const navigate = useNavigate();
  const { courses, isLoading, error } = useTeacherCourses();
  if (isLoading) return <SmallText role="status">Завантажуємо статистику…</SmallText>;
  if (error) return <SmallText role="alert">Не вдалося завантажити статистику курсів.</SmallText>;

  const topicsCount = courses.every((course) => course.topics_count != null)
    ? courses.reduce((total, course) => total + (course.topics_count ?? 0), 0)
    : null;
  const enrollmentsCount = courses.every((course) => course.students_count != null)
    ? courses.reduce((total, course) => total + (course.students_count ?? 0), 0)
    : null;

  return (
    <>
      <StatsList
        items={[
          { label: 'Мої курси', value: courses.length },
          { label: 'Теми в курсах', value: topicsCount },
          { label: 'Зарахування на курси', value: enrollmentsCount },
        ]}
      />
      <Button
        type="button"
        $type="text"
        width="auto"
        $bgColor={'transparent'}
        $txtColor={COLORS.accent}
        className="py-2 align-items-start justify-content-start"
        onClick={() => navigate('/teacher/courses/main')}
      >
        <TextBody $underline $medium>
          До моїх курсів
        </TextBody>
      </Button>
    </>
  );
}

function StatsList({
  items,
}: {
  items: { label: string; value: string | number | null | undefined }[];
}) {
  return (
    <StatsGrid>
      {items.map(({ label, value }) => (
        <Stat key={label}>
          <TextBody $medium>{label}</TextBody>
          <SubTitle>{value ?? '–'}</SubTitle>
        </Stat>
      ))}
    </StatsGrid>
  );
}

const ProfileContent = styled.div`
  display: grid;
  gap: 16px;
  width: 100%;
  color: ${COLORS.text};
`;

const ProfileGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 16px;
  align-items: start;
`;

const ProfileCard = styled.section`
  display: grid;
  gap: 16px;
  min-width: 0;
  padding: clamp(16px, 3vw, 28px);
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 16px;
  background: ${COLORS.lighterBg};
  overflow-wrap: anywhere;

  ${CardTitle} {
    font-size: 1.1em;
  }
`;

const ProfileHeaderCard = styled(ProfileCard)`
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;

  @media (max-width: 576px) {
    align-items: flex-start;
    flex-direction: column;
  }
  @media (max-width: 630px) {
    ${Button} {
      width: 100%;
    }
  }
`;

const ProfileIdentity = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
  max-width: 100%;

  & > div {
    min-width: 0;
  }
`;

const StatsGrid = styled.dl`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 144px), 1fr));
  gap: 12px;
  margin: 0;
`;

const Stat = styled.div`
  display: flex;
  flex-direction: column-reverse;
  justify-content: start;
  gap: 4px;
  padding: 12px 16px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 12px;
  background: ${COLORS.background};

  ${SubTitle} {
    color: ${COLORS.accent};
  }
`;
