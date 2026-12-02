import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { coursesApi } from '../../../api/courses/courses.api';
import { useAuthStore } from '../../../store/auth.store';
import { MarkdownRenderer } from '../../../components/markdown-renderer';
import AppLayout from '../../../components/widgets/app/layout';
import { BasicBlock } from '../../../components/blocks';
import { CardTitle, TextBody } from '../../../assets/styles/typography';
import { getErrorMessage } from '../../../assets/shared/utils/getErrorMessage';

export default function MaterialDetailsTopicPage() {
  const [params] = useSearchParams();
  const id = Number(params.get('id'));
  const userId = useAuthStore((state) => state.user?.id);
  const validId = Number.isInteger(id) && id > 0;
  const topic = useQuery({
    queryKey: ['student-topic-material', userId, id],
    enabled: validId,
    retry: false,
    queryFn: async ({ signal }) => (await coursesApi.getTopicById(id, signal)).data,
  });

  return (
    <AppLayout loadingState={validId && topic.isPending}>
      <BasicBlock width="100%" $gap={16} className="align-items-start">
        <CardTitle>{topic.data?.title ?? 'Матеріал теми'}</CardTitle>
        {!validId && <TextBody>Оберіть тему в навчальному плані.</TextBody>}
        {topic.error && (
          <TextBody role="alert">
            {getErrorMessage(topic.error, 'Не вдалося завантажити матеріал теми.')}
          </TextBody>
        )}
        {topic.data && (
          <>
            {topic.data.passport?.summary ? (
              <MarkdownRenderer content={topic.data.passport.summary} />
            ) : (
              <TextBody>Опис для цієї теми ще недоступний.</TextBody>
            )}
            <Link to={`/student/study-session/topics/details?id=${id}`}>
              Деталі теми та файли курсу
            </Link>
          </>
        )}
      </BasicBlock>
    </AppLayout>
  );
}
