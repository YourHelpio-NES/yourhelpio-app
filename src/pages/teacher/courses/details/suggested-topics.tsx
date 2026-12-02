import { teacherCoursesKey } from '../../../../assets/shared/hooks/useTeacherDashboard';
import { courseTopicsKey } from '../../../../assets/shared/hooks/useCourseTopicsList';
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { courseContentApi, type SuggestedTopic } from '../../../../api/courses/course-content.api';
import { getErrorMessage, isRateLimited } from '../../../../assets/shared/utils/getErrorMessage';
import { CardTitle, TextBody } from '../../../../assets/styles/typography';
import { BasicBlock } from '../../../../components/blocks';
import { Button } from '../../../../components/button';
import { COLORS } from '../../../../assets/styles/colors';
import styled from 'styled-components';
import { InputTypeEnum } from '../../../../assets/shared/constants/input';
import Input from '../../../../components/input';

type SuggestionAction =
  | { type: 'add'; title: string }
  | { type: 'edit'; id: number; title: string }
  | { type: 'approve'; id: number }
  | { type: 'reject'; id: number }
  | { type: 'approveAll'; pendingCount: number };

const statusLabels: Record<SuggestedTopic['status'], string> = {
  PENDING: 'Очікує розгляду',
  APPROVED: 'Схвалено',
  REJECTED: 'Відхилено',
};

const statusColors = {
  PENDING: COLORS.status.warning,
  APPROVED: COLORS.status.success,
  REJECTED: COLORS.status.error,
};

export default function SuggestedTopics({
  courseId,
  userId,
}: {
  courseId: number;
  userId: number | undefined;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const queryKey = ['teacher-course-suggestions', userId, courseId];
  const [editor, setEditor] = useState<{ id?: number; title: string }>();
  const [feedback, setFeedback] = useState('');
  const suggestions = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const { data } = await courseContentApi.getSuggestions(courseId, signal);
      return data;
    },
    retry: false,
    retryOnMount: false,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const pendingCount = suggestions.data?.filter((item) => item.status === 'PENDING').length ?? 0;
  const mutation = useMutation({
    mutationFn: async (action: SuggestionAction) => {
      switch (action.type) {
        case 'add':
          await courseContentApi.addSuggestion(courseId, action.title);
          return 'Пропозицію додано.';
        case 'edit':
          await courseContentApi.editSuggestion(courseId, action.id, action.title);
          return 'Назву збережено.';
        case 'approve':
          await courseContentApi.approveSuggestion(courseId, action.id);
          return 'Пропозицію схвалено. Тема з’явилася у вкладці «Теми».';
        case 'reject':
          await courseContentApi.rejectSuggestion(courseId, action.id);
          return 'Пропозицію відхилено.';
        case 'approveAll': {
          const { data } = await courseContentApi.approveAllSuggestions(courseId);
          if (data.created.length === 0)
            return 'Сервер не створив жодної теми. Перевірте актуальні статуси.';
          if (data.created.length < action.pendingCount) {
            return `Створено тем: ${data.created.length}. Перевірте пропозиції, які ще очікують розгляду.`;
          }
          return `Створено тем: ${data.created.length}. Перейдіть до вкладки «Теми», щоб їх переглянути.`;
        }
      }
    },
    onMutate: () => setFeedback(''),
    onSuccess: (message, action) => {
      setFeedback(message);
      if (action.type === 'add' || action.type === 'edit') setEditor(undefined);
      if (action.type === 'approve' || action.type === 'approveAll') {
        void queryClient.invalidateQueries({ queryKey: teacherCoursesKey(userId) });
        void queryClient.invalidateQueries({ queryKey: courseTopicsKey(userId, courseId) });
      }
    },
    onSettled: (_data, error) => {
      if (!isRateLimited(error)) return queryClient.invalidateQueries({ queryKey });
    },
  });

  const openEditor = (suggestion?: SuggestedTopic) => {
    mutation.reset();
    setFeedback('');
    setEditor({ id: suggestion?.id, title: suggestion?.title ?? '' });
  };

  const saveSuggestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor || mutation.isPending) return;
    const title = editor.title.trim();
    if (!title || title.length > 200) return;

    mutation.mutate(
      editor.id === undefined ? { type: 'add', title } : { type: 'edit', id: editor.id, title }
    );
  };

  const actionsDisabled = mutation.isPending || !!editor;
  const topicsPath = `/teacher/courses/${courseId}/topics`;

  return (
    <BasicBlock width="100%" $gap={12} className="align-items-start">
      <CardTitle>Запропоновані теми</CardTitle>
      <TextBody>
        Після індексації файла натисніть «Оновити пропозиції», щоб перевірити результат генерації.
      </TextBody>
      <div className="d-flex flex-wrap gap-2">
        <Button
          type="button"
          $type="small"
          $bgColor="transparent"
          $brColor={COLORS.primary}
          $txtColor={COLORS.primary}
          disabled={suggestions.isFetching}
          onClick={() => void suggestions.refetch()}
        >
          <TextBody>
            {suggestions.isFetching ? 'Оновлюємо пропозиції…' : 'Оновити пропозиції'}
          </TextBody>
        </Button>

        <Button
          type="button"
          $type="small"
          $bgColor={COLORS.accent}
          $brColor={COLORS.accent}
          disabled={actionsDisabled}
          onClick={() => openEditor()}
        >
          <TextBody>Додати пропозицію</TextBody>
        </Button>

        {pendingCount > 0 && (
          <Button
            type="button"
            $type="small"
            $bgColor="transparent"
            $brColor={COLORS.status.success}
            $txtColor={COLORS.status.success}
            disabled={actionsDisabled}
            onClick={() => mutation.mutate({ type: 'approveAll', pendingCount })}
          >
            <TextBody>Схвалити всі ({pendingCount})</TextBody>
          </Button>
        )}
      </div>

      {editor && (
        <form
          onSubmit={saveSuggestion}
          className="d-flex flex-column align-items-start gap-2 w-100"
        >
          <Input
            type={InputTypeEnum.TEXT}
            value={editor.title}
            setValue={(value) => setEditor({ ...editor, title: String(value ?? '') })}
            label={editor.id === undefined ? 'Назва нової теми' : 'Назва теми'}
            placeholder={
              editor.id === undefined ? 'Введіть назву нової теми' : 'Введіть оновлену назву теми'
            }
          />

          <div className="d-flex flex-wrap gap-2">
            <Button
              type="submit"
              $type="small"
              $bgColor={COLORS.accent}
              $brColor={COLORS.accent}
              disabled={!editor.title.trim() || mutation.isPending}
            >
              <TextBody>Зберегти пропозицію</TextBody>
            </Button>

            <Button
              type="button"
              $type="small"
              $bgColor="transparent"
              $brColor={COLORS.secondary}
              $txtColor={COLORS.text}
              disabled={mutation.isPending}
              onClick={() => {
                setEditor(undefined);
                mutation.reset();
              }}
            >
              <TextBody>Скасувати</TextBody>
            </Button>
          </div>
        </form>
      )}

      {mutation.isPending && (
        <div role="status">
          <TextBody>Зберігаємо зміни…</TextBody>
        </div>
      )}
      {feedback && (
        <div role="status">
          <TextBody>{feedback}</TextBody>
        </div>
      )}
      {mutation.isError && (
        <div role="alert">
          <TextBody>{getErrorMessage(mutation.error, 'Не вдалося оновити пропозиції.')}</TextBody>
        </div>
      )}
      {suggestions.isPending && <TextBody>Завантажуємо пропозиції…</TextBody>}
      {suggestions.isError && (
        <div role="alert">
          <TextBody>
            {getErrorMessage(suggestions.error, 'Не вдалося завантажити пропозиції.')}
          </TextBody>
        </div>
      )}
      {suggestions.isSuccess && suggestions.data.length === 0 && (
        <TextBody>Запропонованих тем ще немає.</TextBody>
      )}
      {!!suggestions.data?.length && (
        <ul className="list-group w-100">
          {suggestions.data.map((suggestion) => (
            <li
              key={suggestion.id}
              className="list-group-item d-flex align-items-center flex-wrap gap-3"
            >
              <TextBody $medium className="text-break">
                {suggestion.title}
              </TextBody>
              <SuggestionStatus $color={statusColors[suggestion.status]}>
                {statusLabels[suggestion.status]}
              </SuggestionStatus>
              {suggestion.status === 'PENDING' && (
                <div className="d-flex flex-wrap gap-2 ms-auto">
                  <Button
                    type="button"
                    $type="small"
                    $bgColor="transparent"
                    $brColor={COLORS.primary}
                    $txtColor={COLORS.primary}
                    disabled={actionsDisabled}
                    onClick={() => openEditor(suggestion)}
                  >
                    <TextBody>Редагувати</TextBody>
                  </Button>

                  <Button
                    type="button"
                    $type="small"
                    $bgColor="transparent"
                    $brColor={COLORS.status.success}
                    $txtColor={COLORS.status.success}
                    disabled={actionsDisabled}
                    onClick={() =>
                      mutation.mutate({
                        type: 'approve',
                        id: suggestion.id,
                      })
                    }
                  >
                    <TextBody>Схвалити</TextBody>
                  </Button>

                  <Button
                    type="button"
                    $type="small"
                    $bgColor="transparent"
                    $brColor={COLORS.status.error}
                    $txtColor={COLORS.status.error}
                    disabled={actionsDisabled}
                    onClick={() =>
                      mutation.mutate({
                        type: 'reject',
                        id: suggestion.id,
                      })
                    }
                  >
                    <TextBody>Відхилити</TextBody>
                  </Button>
                </div>
              )}
              {suggestion.status === 'APPROVED' && suggestion.topic_id && (
                <Button
                  type="button"
                  $type="text"
                  width="auto"
                  $bgColor="transparent"
                  $txtColor={COLORS.primary}
                  className="p-0 ms-auto"
                  onClick={() => navigate(`${topicsPath}/details?id=${suggestion.topic_id}`)}
                >
                  <TextBody $underline>Переглянути тему</TextBody>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </BasicBlock>
  );
}

const SuggestionStatus = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;

  padding: 4px 12px;
  border-radius: 24px;

  color: ${({ $color }) => $color};

  background-color: ${({ $color }) => `color-mix(in srgb, ${$color} 12%, transparent)`};

  font-size: 12px;
  font-weight: 500;
`;
