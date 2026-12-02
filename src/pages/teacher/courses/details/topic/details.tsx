import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { courseContentApi } from '../../../../../api/courses/course-content.api';
import { DoneIcon } from '../../../../../assets/images/icons/done-icon';
import { coursesApi } from '../../../../../api/courses/courses.api';
import { courseTopicsKey } from '../../../../../assets/shared/hooks/useCourseTopicsList';
import { useAuthStore } from '../../../../../store/auth.store';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { BlocksElementIcon } from '../../../../../assets/images/icons/blocks-element-icon';
import { COLORS } from '../../../../../assets/styles/colors';
import { CardTitle, SmallText, TextBody } from '../../../../../assets/styles/typography';
import { BasicBlock } from '../../../../../components/blocks';
import { Button } from '../../../../../components/button';
import { StatusTopicButton } from '../../../../../components/row-table-action';
import {
  GeneralKeywords,
  ResultStudyingBlock,
  TextBlock,
} from '../../../../../components/topic-details-content';
import styled from 'styled-components';
import { BREAKPOINTS, media } from '../../../../../assets/styles/breakpoints';
import { TopicDetailsStatusEnum } from '../../../../../assets/shared/constants/details-course';
import { useTeacherTopic } from '../../../../../assets/shared/hooks/useTopicDetails';
import { getErrorMessage } from '../../../../../assets/shared/utils/getErrorMessage';
import QuestionPool from './question-pool';

export default function TopicDetailsMainPageCourseTab() {
  const courseId = useOutletContext<number>();
  const [searchParams] = useSearchParams();
  const topicId = Number(searchParams.get('id'));

  const navigate = useNavigate();

  const query = useTeacherTopic(courseId, topicId);
  const topic = query.data;
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const approval = useMutation({
    mutationFn: () => coursesApi.approveTopic(topicId),
    onSuccess: async ({ data }) => {
      queryClient.setQueryData(query.queryKey, data);
      await queryClient.invalidateQueries({ queryKey: courseTopicsKey(userId, courseId) });
    },
  });

  const retry = useMutation({
    mutationFn: () => coursesApi.retryPassport(topicId),
    onSuccess: async ({ data }) => {
      queryClient.setQueryData(query.queryKey, data);
      await queryClient.invalidateQueries({ queryKey: courseTopicsKey(userId, courseId) });
    },
  });

  const materials = useQuery({
    queryKey: ['teacher-course-materials', userId, courseId],
    queryFn: async ({ signal }) =>
      (await courseContentApi.getMaterials(courseId, signal)).data.materials,
    enabled: userId !== undefined && query.validId && topic?.course_id === courseId,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const relatedMaterials =
    topic?.material_id == null
      ? (materials.data ?? [])
      : (materials.data ?? []).filter((material) => material.id === topic.material_id);

  if (!query.validId) return <TextBody>Оберіть тему зі списку.</TextBody>;
  if (query.isPending) return <TextBody>Завантаження…</TextBody>;
  if (!topic) {
    return (
      <div role="alert">
        <TextBody>{getErrorMessage(query.error, 'Не вдалося завантажити тему.')}</TextBody>
        <Button type="button" onClick={() => void query.refetch()}>
          Оновити тему
        </Button>
      </div>
    );
  }

  return (
    <DetailsBlock width="100%" $direction="row" $gap={40} $bgColor={COLORS.lighterBg}>
      <BasicBlock
        className="align-items-start flex-grow-1"
        width="65%"
        $gap={24}
        $bgColor={COLORS.lighterBg}
      >
        <span className="d-flex w-100 gap-3 align-items-start justify-content-between">
          <span className="d-flex gap-2 align-items-start">
            <BlocksElementIcon size={28} />
            <CardTitle>Тема «{topic.title}»</CardTitle>
          </span>
          <StatusTopicButton status={TopicDetailsStatusEnum[topic.status]} width="auto" />
        </span>

        {!topic.passport ? (
          <TextBody>
            {topic.status === 'FAILED'
              ? 'Не вдалося сформувати паспорт теми.'
              : 'AI ще формує опис, результати навчання та ключові терміни цієї теми…'}
          </TextBody>
        ) : (
          <>
            <TextBlock>{topic.passport?.summary}</TextBlock>
            <ResultStudyingBlock learningOutcomesArr={topic.passport?.outcomes ?? []} />
            <GeneralKeywords keywordsArr={topic.passport?.keywords ?? []} />
          </>
        )}
      </BasicBlock>

      <BasicBlock $gap={12} className="flex-grow-1" $bgColor={COLORS.lighterBg} width="35%">
        <Button
          className="text-nowrap"
          $type="large"
          width="auto"
          $bgColor="transparent"
          $txtColor={COLORS.accent}
          $brColor={COLORS.accent}
          $brWidth="2"
          disabled={!topic.passport}
          onClick={() => navigate(`/teacher/courses/${courseId}/topics/update?id=${topicId}`)}
        >
          <TextBody $medium>Редагувати</TextBody>
        </Button>
        {topic.status === 'PROCESSING' &&
          (topic.passport ? (
            <Button type="button" disabled={approval.isPending} onClick={() => approval.mutate()}>
              Схвалити паспорт теми
            </Button>
          ) : (
            <Button type="button" disabled={query.isFetching} onClick={() => void query.refetch()}>
              Оновити статус теми
            </Button>
          ))}
        {approval.error && (
          <TextBody role="alert">
            {getErrorMessage(approval.error, 'Не вдалося схвалити тему.')}
          </TextBody>
        )}
        {topic.status === 'FAILED' && (
          <Button type="button" disabled={retry.isPending} onClick={() => retry.mutate()}>
            Повторити генерацію
          </Button>
        )}
        {retry.error && (
          <TextBody role="alert">
            {getErrorMessage(retry.error, 'Не вдалося повторити генерацію.')}
          </TextBody>
        )}

        <Section>
          <TextBody $medium>
            {topic.material_id == null ? 'Матеріали курсу' : 'Матеріал теми'}
          </TextBody>
          {materials.isPending && <SmallText role="status">Завантажуємо матеріали…</SmallText>}
          {materials.isError && (
            <ErrorText role="alert">
              Не вдалося завантажити матеріали.
              <RetryMaterials
                type="button"
                disabled={materials.isFetching}
                onClick={() => void materials.refetch()}
              >
                Спробувати ще раз
              </RetryMaterials>
            </ErrorText>
          )}
          {materials.isSuccess && relatedMaterials.length === 0 && (
            <SmallText>Матеріалів поки немає.</SmallText>
          )}
          <MaterialsList>
            {relatedMaterials.map((material, index) => (
              <MaterialItem key={material.id}>
                <TextBody>
                  {index + 1}) {material.filename}
                </TextBody>
                {material.status === 'indexed' ? (
                  <DoneIcon size={18} color={COLORS.status.success} />
                ) : (
                  <MaterialState $status={material.status}>
                    {material.status === 'failed' ? 'Помилка обробки' : 'Обробляється'}
                  </MaterialState>
                )}
              </MaterialItem>
            ))}
          </MaterialsList>
          <Button
            type="button"
            $type="text"
            width="auto"
            $bgColor="transparent"
            $txtColor={COLORS.primary}
            className="p-0"
            onClick={() => navigate(`/teacher/courses/${topic.course_id}/materials`)}
          >
            <TextBody $underline>Перейти до матеріалів</TextBody>
          </Button>
        </Section>

        {topic.status === 'APPROVED' && <QuestionPool key={topicId} topicId={topicId} />}
      </BasicBlock>
    </DetailsBlock>
  );
}

export const DetailsBlock = styled(BasicBlock)`
  ${media(BREAKPOINTS.ml)} {
    flex-direction: column;
  }
`;

const Section = styled.section`
  display: grid;
  justify-items: start;
  gap: 12px;
  width: 100%;
  min-width: 0;
  margin-top: 8px;
`;

const MaterialsList = styled.ul`
  display: grid;
  gap: 10px;
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const MaterialItem = styled.li`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  span:first-child {
    overflow-wrap: anywhere;
    min-width: 0;
  }
  svg {
    flex-shrink: 0;
  }
`;

const MaterialState = styled(SmallText)<{ $status: 'pending' | 'indexed' | 'failed' }>`
  --material-status-color: ${({ $status }) =>
    $status === 'indexed'
      ? COLORS.status.success
      : $status === 'failed'
        ? COLORS.status.error
        : COLORS.status.warning};
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--material-status-color) 12%, ${COLORS.lighterBg});
  color: ${COLORS.text};
  font-size: 0.75rem;
  line-height: 1.4;
  svg {
    flex-shrink: 0;
  }
`;

const ErrorText = styled(SmallText)`
  color: ${COLORS.status.error};
`;

const RetryMaterials = styled.button`
  margin-left: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: ${COLORS.text};
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
  &:focus-visible {
    outline: 2px solid ${COLORS.accent};
    outline-offset: 3px;
  }
`;
