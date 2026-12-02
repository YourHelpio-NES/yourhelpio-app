import { useState } from 'react';
import { coursesApi } from '../../../../api/courses/courses.api';
import type { CourseEntity } from '../../../../api/courses/courses.types';
import { getErrorMessage } from '../../../../assets/shared/utils/getErrorMessage';
import { BasicBlock } from '../../../../components/blocks';
import { Button } from '../../../../components/button';
import { CardTitle, SmallText, TextBody } from '../../../../assets/styles/typography';
import { COLORS } from '../../../../assets/styles/colors';
import { Controller, useForm } from 'react-hook-form';
import NumberInput from '../../../../components/number-input';
import styled from 'styled-components';

const fields = [
  { key: 'tasks_per_session_base', label: 'Завдань у базовій сесії', min: 1 },
  { key: 'tasks_per_session_express', label: 'Завдань у прискореній сесії', min: 1 },
  { key: 'certificate_questions_target', label: 'Завдань для сертифіката', min: 1 },
  { key: 'target_score', label: 'Цільова кількість балів', min: 1 },
  { key: 'time_limit_per_question', label: 'Час на запитання, секунд (0 — без обмеження)', min: 0 },
] as const;

type SettingsFieldKey = (typeof fields)[number]['key'];

type SettingsFormValues = Record<SettingsFieldKey, string>;

export default function CourseSettings({
  course,
  onSaved,
  onCancel,
}: {
  course: CourseEntity;
  onSaved: (course: CourseEntity) => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState('');

  const {
    control,
    handleSubmit,
    formState: { isSubmitting, isDirty },
  } = useForm<SettingsFormValues>({
    defaultValues: Object.fromEntries(
      fields.map(({ key }) => [key, String(course[key] ?? '')])
    ) as SettingsFormValues,
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });

  const save = handleSubmit(async (values) => {
    setError('');

    try {
      const settings = Object.fromEntries(fields.map(({ key }) => [key, Number(values[key])]));

      const { data } = await coursesApi.updateSettings(course.id, settings);

      onSaved(data.course);
    } catch (error) {
      setError(getErrorMessage(error, 'Не вдалося зберегти налаштування.'));
    }
  });

  return (
    <BasicBlock width="100%" $gap={12} className="align-items-start rounded-4 p-3">
      <span className="d-flex flex-column gap-0">
        <CardTitle>Налаштування навчання</CardTitle>

        <TextBody>
          Налаштуйте параметри навчального процесу, відповідно до яких формуватимуться завдання для
          студентів курсу
        </TextBody>
      </span>

      <SettingsFields noValidate className="d-flex flex-column gap-3 w-100" onSubmit={save}>
        {fields.map(({ key, label, min }) => (
          <Controller
            key={key}
            name={key}
            control={control}
            rules={{
              required: 'Обов’язкове поле',
              validate: {
                integer: (value) =>
                  (value.trim() !== '' && Number.isSafeInteger(Number(value))) ||
                  'Введіть ціле число',

                min: (value) => Number(value) >= min || `Мінімальне значення – ${min}`,
              },
            }}
            render={({ field, fieldState }) => (
              <NumberInput
                name={field.name}
                inputRef={field.ref}
                value={field.value ?? ''}
                setValue={(value) => {
                  field.onChange(value);

                  if (error) setError('');
                }}
                onBlur={field.onBlur}
                label={label}
                description={`Мінімальне значення – ${min}`}
                min={min}
                errorText={fieldState.error?.message}
                disabled={isSubmitting}
              />
            )}
          />
        ))}

        {error && (
          <SmallText role="alert" $color={COLORS.status.error}>
            {error}
          </SmallText>
        )}

        <div className="d-flex flex-wrap gap-2">
          <Button
            type="submit"
            $type="large"
            width="auto"
            $bgColor={COLORS.accent}
            $brColor={COLORS.accent}
            $txtColor={COLORS.background}
            disabled={isSubmitting || !isDirty}
          >
            <TextBody $medium>{isSubmitting ? 'Зберігаємо…' : 'Зберегти налаштування'}</TextBody>
          </Button>

          <Button
            type="button"
            $type="large"
            width="auto"
            $brColor={COLORS.accent}
            $txtColor={COLORS.accent}
            $brWidth={'2'}
            $bgColor={'transparent'}
            disabled={isSubmitting}
            onClick={onCancel}
          >
            <TextBody $medium>Скасувати</TextBody>
          </Button>
        </div>
      </SettingsFields>
    </BasicBlock>
  );
}

const SettingsFields = styled.form`
  display: flex;
  flex-direction: column;
  width: 100%;

  & > * {
    padding: 16px 0;
  }

  & > *:not(:last-child) {
    border-bottom: 1px solid ${COLORS.boxShadow};
  }
`;
