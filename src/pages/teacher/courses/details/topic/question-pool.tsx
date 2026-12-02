import { useMutation, useQuery } from '@tanstack/react-query';
import { coursesApi } from '../../../../../api/courses/courses.api';
import { useAuthStore } from '../../../../../store/auth.store';
import { getErrorMessage } from '../../../../../assets/shared/utils/getErrorMessage';
import { BasicBlock } from '../../../../../components/blocks';
import { Button } from '../../../../../components/button';
import { TextBody } from '../../../../../assets/styles/typography';
import { COLORS } from '../../../../../assets/styles/colors';

export default function QuestionPool({ topicId }: { topicId: number }) {
  const userId = useAuthStore((state) => state.user?.id);
  const pool = useQuery({
    queryKey: ['question-pool', userId, topicId],
    queryFn: async ({ signal }) => (await coursesApi.getQuestionPool(topicId, signal)).data.levels,
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
  const generate = useMutation({
    mutationFn: () => coursesApi.generateQuestionPool(topicId),
  });

  return (
    <BasicBlock width="100%" $gap={8} className="align-items-start p-3 rounded-4">
      <TextBody $medium>Банк запитань</TextBody>
      {pool.isPending && <TextBody>Завантажуємо банк запитань…</TextBody>}
      {pool.error && (
        <TextBody role="alert">
          {getErrorMessage(pool.error, 'Не вдалося завантажити банк запитань.')}
        </TextBody>
      )}
      {pool.data && (
        <ul className="mb-0">
          {Object.entries(pool.data).map(([level, count]) => (
            <li key={level}>
              <TextBody>
                {level} – невикористаних {count.unused} з {count.total}
              </TextBody>
            </li>
          ))}
        </ul>
      )}
      {generate.error && (
        <TextBody role="alert">
          {getErrorMessage(generate.error, 'Не вдалося запустити генерацію.')}
        </TextBody>
      )}
      {generate.isSuccess && (
        <TextBody role="status">Генерацію запущено. Оновіть статус після її завершення.</TextBody>
      )}
      <div className="d-flex flex-wrap gap-2">
        <Button
          type="button"
          $type="small"
          disabled={pool.isFetching}
          onClick={() => void pool.refetch()}
        >
          <TextBody>Оновити банк</TextBody>
        </Button>
        <Button
          type="button"
          $type="small"
          $bgColor={COLORS.lighterBg}
          $txtColor={COLORS.primary}
          $brColor={COLORS.primary}
          disabled={generate.isPending}
          onClick={() => generate.mutate()}
        >
          <TextBody>{generate.isPending ? 'Запускаємо…' : 'Згенерувати запитання'}</TextBody>
        </Button>
      </div>
    </BasicBlock>
  );
}
