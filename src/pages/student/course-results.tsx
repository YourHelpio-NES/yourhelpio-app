import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { learningApi } from '../../api/learning/learning.api';
import { coursesApi } from '../../api/courses/courses.api';
import { useAuthStore } from '../../store/auth.store';
import { getErrorMessage } from '../../assets/shared/utils/getErrorMessage';
import { CardTitle, TextBody } from '../../assets/styles/typography';
import { BasicBlock } from '../../components/blocks';
import AppLayout from '../../components/widgets/app/layout';

function answerText(answer: unknown): string {
  if (answer == null) return '—';
  if (typeof answer === 'string') return answer;
  return JSON.stringify(answer);
}

export default function CourseResultsPage() {
  const id = Number(useParams().courseId);
  const userId = useAuthStore((state) => state.user?.id);
  const valid = Number.isInteger(id) && id > 0;
  const progress = useQuery({
    queryKey: ['certificate-progress', userId, id],
    queryFn: async () => (await coursesApi.getDetailsById(id)).data.certificate_progress,
    enabled: valid,
    retry: false,
  });
  const earned = progress.data?.certificate_earned;
  const results = useQuery({
    queryKey: ['certificate-results', userId, id],
    queryFn: async ({ signal }) => (await learningApi.courseResults(id, signal)).data.results,
    enabled: valid && !!earned,
    retry: false,
  });

  return (
    <AppLayout loadingState={valid && (progress.isPending || (!!earned && results.isPending))}>
      <BasicBlock width="100%" $gap={16} className="align-items-start">
        <CardTitle>Результати курсу</CardTitle>
        <Link to={valid ? `/student/study-plan?course=${id}` : '/student/study-plan'}>
          До навчального плану
        </Link>
        {!valid && <TextBody>Оберіть курс.</TextBody>}
        {progress.data && !earned && (
          <TextBody>Результати відкриються після отримання сертифіката.</TextBody>
        )}
        {(progress.error || results.error) && (
          <TextBody role="alert">
            {getErrorMessage(progress.error ?? results.error, 'Не вдалося завантажити результати.')}
          </TextBody>
        )}
        {results.isSuccess && !results.data.length && (
          <TextBody>Збережених відповідей немає.</TextBody>
        )}
        {results.data?.map(({ topic_id, topic_title, tasks }) => (
          <details className="border rounded p-3 w-100" key={topic_id}>
            <summary>{topic_title}</summary>
            {tasks.map((task, index) => (
              <article className="border-top py-2" key={index}>
                <TextBody $medium>{task.question}</TextBody>
                <TextBody>Ваша відповідь · {answerText(task.student_answer)}</TextBody>
                <TextBody>Правильна відповідь · {answerText(task.correct_answer)}</TextBody>
                <TextBody>
                  {task.is_correct ? 'Правильно' : 'Неправильно'} · Балів: {task.score_earned}
                </TextBody>
                {task.explanation && <TextBody>{task.explanation}</TextBody>}
                {task.feedback && <TextBody>{task.feedback}</TextBody>}
              </article>
            ))}
          </details>
        ))}
      </BasicBlock>
    </AppLayout>
  );
}
