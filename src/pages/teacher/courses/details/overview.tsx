import { useMutation } from '@tanstack/react-query';
import { coursesApi } from '../../../../api/courses/courses.api';
import { getErrorMessage } from '../../../../assets/shared/utils/getErrorMessage';
import { BlocksElementIcon } from '../../../../assets/images/icons/blocks-element-icon';
import { COLORS } from '../../../../assets/styles/colors';
import { CardTitle, TextBody } from '../../../../assets/styles/typography';
import { BasicBlock } from '../../../../components/blocks';
import { Button } from '../../../../components/button';
import { ProgressBar } from '../../../../components/progress-bar';
import { LabelValue } from '../../../../components/topic-details-content';
import { TableBlock } from '../../../student/dashboard';

import graphIcon from '../../../../assets/images/icons/graph-grow.png';
import { useCourseDetailsTeacher } from '../../../../assets/shared/hooks/useCourseDetailsStudent';
import { useOutletContext } from 'react-router-dom';
import { useState } from 'react';
import CourseSettings from './course-settings';
import { courseJoinPath } from '../../../../assets/shared/utils/courseInvite';
import showToast from '../../../../components/toast/show';
import { ToastTypeEnum } from '../../../../assets/shared/constants/custom-toast';
import { useTeacherDashboard } from '../../../../assets/shared/hooks/useTeacherDashboard';
import { useSignInForm } from '../../../../assets/shared/hooks/validators/useSignInForm';
import { Controller } from 'react-hook-form';
import Input from '../../../../components/input';
import { InputTypeEnum } from '../../../../assets/shared/constants/input';
import { CopyCell } from '../../../../assets/shared/utils/table/student';

export default function OverviewDetailsCourseTab() {
  const id = useOutletContext<number>();
  return <CourseOverview key={id} id={id} />;
}

function CourseOverview({ id }: { id: number }) {
  const { course: details, isLoading, updateCourse } = useCourseDetailsTeacher(id);
  const [inviting, setInviting] = useState(false);
  const invite = useMutation({
    mutationFn: (email: string) => coursesApi.inviteStudent(id, email),
  });
  const [editing, setEditing] = useState(false);
  const { averageProgress } = useTeacherDashboard(id);

  const { form } = useSignInForm();
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = form;

  if (isLoading) return <TextBody>Завантаження...</TextBody>;
  if (!details) return <TextBody>Курс не знайдено.</TextBody>;

  console.log(details);

  const copyInvite = async () => {
    try {
      const url = new URL(courseJoinPath(details.invite_code), window.location.origin);
      await navigator.clipboard.writeText(url.href);
      showToast(ToastTypeEnum.SUCCESS, 'Посилання скопійовано');
    } catch {
      showToast(ToastTypeEnum.ERROR, 'Не вдалося скопіювати посилання');
    }
  };

  const submitInvitation = handleSubmit(({ email }) => {
    const address = email.trim();

    if (!address || invite.isPending) return;

    invite.mutate(address, {
      onSuccess: () => {
        reset({ email: '' });
      },
    });

    if (invite.error) {
      showToast(
        ToastTypeEnum.ERROR,
        'Помилка',
        getErrorMessage(invite.error, 'Не вдалося надіслати запрошення')
      );
      return;
    }

    if (invite.isSuccess) {
      showToast(ToastTypeEnum.SUCCESS, 'Успіх', 'Запрошення поставлено в чергу');
      return;
    }
  });

  return (
    <>
      <BasicBlock
        $direction={'row'}
        $gap={24}
        className="align-items-start flex-lg-nowrap flex-wrap"
        $bgColor={COLORS.lighterBg}
      >
        <span className="d-flex flex-column gap-3 align-items-start">
          <span className="d-flex gap-2 align-items-start">
            <BlocksElementIcon size={28} />
            <CardTitle>{details.title}</CardTitle>
          </span>
          <TextBody>{details.description || 'Опис курсу не додано'}</TextBody>
        </span>
        <Button type="button" $type="large" onClick={() => setEditing(true)} disabled={editing}>
          <TextBody className="text-nowrap" $medium>
            Налаштувати навчання
          </TextBody>
        </Button>
      </BasicBlock>

      {editing && (
        <CourseSettings
          course={details}
          onCancel={() => setEditing(false)}
          onSaved={(course) => {
            updateCourse(course);
            setEditing(false);
            showToast(ToastTypeEnum.SUCCESS, 'Налаштування збережено');
          }}
        />
      )}

      <BasicBlock
        $direction={'row'}
        $gap={24}
        className="justify-content-between flex-lg-row flex-column-reverse"
        $bgColor={COLORS.lighterBg}
        width="100%"
      >
        <BasicBlock className="flex-grow-1" width="auto" $gap={24} $bgColor={COLORS.lighterBg}>
          <span className="d-flex flex-column gap-2">
            <LabelValue label="Дата створення:">
              <TextBody $medium>
                {new Date(details.created_at).toLocaleDateString('uk-UA')}
              </TextBody>
            </LabelValue>
            <LabelValue label="Кількість тем:">
              <TextBody $medium>{details.topics_count ?? 'Теми поки не додано'}</TextBody>
            </LabelValue>
          </span>
          <span className="d-flex flex-column gap-2">
            <LabelValue label="Записано студентів:">
              <TextBody $medium>{details.students_count ?? 'Поки немає учасників курсу'}</TextBody>
            </LabelValue>
            <LabelValue label="Код запрошення:">
              <CopyCell
                value={details.invite_code}
                successResultText="Код успішно скопійовано"
                errorResultText="Не вдалося скопіювати код"
                isBolder
              />
            </LabelValue>
            <span className="d-flex gap-lg-3 gap-1 pt-3 align-items-center">
              <Button
                type="button"
                width={inviting ? '50%' : '100%'}
                $type="large"
                onClick={() => void copyInvite()}
              >
                <TextBody className="text-nowrap">Скопіювати посилання</TextBody>
              </Button>
              {!inviting && (
                <Button
                  type="button"
                  $type="large"
                  width={'100%'}
                  disabled={invite.isPending}
                  onClick={() => setInviting(!inviting)}
                >
                  <TextBody className="text-nowrap">Запросити на email</TextBody>
                </Button>
              )}
            </span>
            {inviting && (
              <div className="d-flex flex-column gap-2 align-items-start">
                <Controller
                  name="email"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type={InputTypeEnum.EMAIL}
                      value={field.value}
                      setValue={field.onChange}
                      label="Електронна пошта студента"
                      placeholder="Example@university.edu.ua"
                      errorText={errors.email?.message}
                      onBlur={field.onBlur}
                    />
                  )}
                />
                <span className="d-flex gap-2">
                  <Button
                    type="submit"
                    $type="small"
                    disabled={invite.isPending}
                    onClick={() => void submitInvitation()}
                    $bgColor={COLORS.primary}
                    $brColor={COLORS.primary}
                  >
                    <TextBody>Надіслати запрошення</TextBody>
                  </Button>
                  <Button
                    $type="small"
                    onClick={() => setInviting(false)}
                    $bgColor={'transparent'}
                    $brColor={COLORS.primary}
                    $txtColor={COLORS.primary}
                    $brWidth={'2'}
                  >
                    <TextBody>Закрити форму</TextBody>
                  </Button>
                </span>
              </div>
            )}
          </span>
        </BasicBlock>

        <BasicBlock
          className="flex-grow-1 align-items-start"
          width={'auto'}
          $gap={16}
          $bgColor={COLORS.lighterBg}
        >
          <TableBlock
            width={'100%'}
            $gap={16}
            $bgColor={COLORS.lighterBg}
            $titleColor={COLORS.primary}
          >
            <span className="d-flex gap-2 align-items-center">
              <img src={graphIcon} alt="graph-grow-icon" width={28} height={28} />
              <TextBody $medium>Середній прогрес</TextBody>
              {averageProgress === null ? (
                <TextBody className="ms-auto">Немає даних</TextBody>
              ) : (
                <CardTitle className="ms-auto" style={{ color: COLORS.primary }}>
                  {averageProgress}
                </CardTitle>
              )}
            </span>
            {averageProgress !== null && (
              <ProgressBar value={averageProgress} showPercent={false} />
            )}
          </TableBlock>
        </BasicBlock>
      </BasicBlock>
    </>
  );
}
