import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import styled from 'styled-components';
import { teacherAnalyticsApi } from '../../../api/courses/courses.api';
import type { HeatmapTopicEntry, TeacherCourseAnalytics } from '../../../api/courses/courses.types';
import { BlocksElementIcon } from '../../../assets/images/icons/blocks-element-icon';
import { StudentCardIcon } from '../../../assets/images/icons/student-card-icon';
import {
  useTeacherStudents,
  type TeacherStudentWithCourses,
} from '../../../assets/shared/hooks/useTeacherStudents';
import { getErrorMessage, isRateLimited } from '../../../assets/shared/utils/getErrorMessage';
import { COLORS } from '../../../assets/styles/colors';
import { CardTitle, SmallText, TextBody } from '../../../assets/styles/typography';
import { Button } from '../../../components/button';
import { SimpleTable } from '../../../components/table';
import AppLayout from '../../../components/widgets/app/layout';
import { useAuthStore } from '../../../store/auth.store';
import { CopyCell } from '../../../assets/shared/utils/table/student';
import { ArrowIcon } from '../../../assets/images/icons/arrow-icon';

type CourseState = 'completed' | 'in_progress' | 'no_progress' | 'unavailable';
type CourseAnalyticsResult = {
  courseId: number;
  analytics: TeacherCourseAnalytics | null;
  error: string | null;
};
type AttentionTopic = HeatmapTopicEntry & { courseId: number; courseTitle: string };

const ATTENTION_THRESHOLD = 60;
const numberFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });
const STATE_LABELS: Record<CourseState, string> = {
  completed: 'Завершено',
  in_progress: 'У процесі',
  no_progress: 'Без прогресу',
  unavailable: 'Немає даних',
};
const STATE_COLORS: Record<CourseState, string> = {
  completed: COLORS.status.success,
  in_progress: '#93631C',
  no_progress: COLORS.secondaryDark,
  unavailable: COLORS.secondaryDark,
};

function validProgress(value: number): number | null {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : null;
}

function summarizeTopics(topics: HeatmapTopicEntry[] | undefined) {
  const values = topics?.map((topic) => validProgress(topic.progress_pct)) ?? [];
  const complete = values.length > 0 && values.every((value) => value !== null && value >= 100);
  const hasData = values.length > 0 && values.every((value) => value !== null);
  const average = hasData
    ? Math.floor(
        (values.reduce<number>((sum, value) => sum + (value ?? 0), 0) / values.length) * 10
      ) / 10
    : null;
  const state: CourseState = !hasData
    ? 'unavailable'
    : complete
      ? 'completed'
      : values.some((value) => value !== null && value > 0)
        ? 'in_progress'
        : 'no_progress';
  return { average, state };
}

function EmptyMessage({ children }: { children: string }) {
  return (
    <EmptyState>
      <SmallText $color={COLORS.secondaryDark}>{children}</SmallText>
    </EmptyState>
  );
}

function StudentOverview({ student }: { student: TeacherStudentWithCourses }) {
  const userId = useAuthStore((state) => state.user?.id);
  const client = useQueryClient();
  const courseIds = student.courses.map((course) => course.id);
  const analytics = useQuery({
    queryKey: ['teacher-student-course-analytics', userId, student.id, courseIds],
    enabled: userId !== undefined && courseIds.length > 0,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const results: CourseAnalyticsResult[] = [];
      let rateLimitMessage: string | null = null;

      for (const courseId of courseIds) {
        signal.throwIfAborted();
        const queryKey = ['teacher-analytics', userId, courseId] as const;
        if (rateLimitMessage !== null) {
          results.push({
            courseId,
            analytics: client.getQueryData<TeacherCourseAnalytics>(queryKey) ?? null,
            error: rateLimitMessage,
          });
          continue;
        }
        try {
          const data = await client.fetchQuery({
            queryKey,
            queryFn: async ({ signal: courseSignal }) =>
              (await teacherAnalyticsApi.getCourseAnalytics(courseId, courseSignal)).data,
            staleTime: 30_000,
            retry: false,
          });
          signal.throwIfAborted();
          results.push({ courseId, analytics: data, error: null });
        } catch (error) {
          signal.throwIfAborted();
          const message = getErrorMessage(error, 'Не вдалося завантажити статистику курсу.');
          results.push({
            courseId,
            analytics: client.getQueryData<TeacherCourseAnalytics>(queryKey) ?? null,
            error: message,
          });
          if (isRateLimited(error)) rateLimitMessage = message;
        }
      }
      return results;
    },
  });

  const statsByCourse = useMemo(
    () => new Map(analytics.data?.map((entry) => [entry.courseId, entry]) ?? []),
    [analytics.data]
  );
  const attentionTopics = useMemo<AttentionTopic[]>(
    () =>
      student.courses
        .flatMap((course) => {
          const topics =
            statsByCourse
              .get(course.id)
              ?.analytics?.heatmap.find((row) => row.student_id === student.id)?.topics ?? [];
          return topics
            .filter((topic) => {
              const value = validProgress(topic.progress_pct);
              return value !== null && value > 0 && value < ATTENTION_THRESHOLD;
            })
            .map((topic) => ({ ...topic, courseId: course.id, courseTitle: course.title }));
        })
        .sort(
          (a, b) =>
            a.progress_pct - b.progress_pct || a.topic_title.localeCompare(b.topic_title, 'uk')
        ),
    [student, statsByCourse]
  );

  const columns = useMemo<ColumnDef<AttentionTopic>[]>(
    () => [
      {
        accessorKey: 'topic_title',
        header: 'Тема',
        cell: ({ row }) => (
          <TopicName>
            <TopicMarker aria-hidden="true" />
            <TextBody as="span" $medium>
              {row.original.topic_title}
            </TextBody>
          </TopicName>
        ),
      },
      {
        accessorKey: 'courseTitle',
        header: 'Курс',
        cell: ({ row }) => (
          <SmallText as="span" $color={COLORS.secondaryDark}>
            {row.original.courseTitle}
          </SmallText>
        ),
      },
      {
        accessorKey: 'progress_pct',
        header: 'Прогрес',
        cell: ({ row }) => (
          <TextBody $medium $color={COLORS.accent}>
            {numberFormat.format(validProgress(row.original.progress_pct) ?? 0)}%
          </TextBody>
        ),
      },
      {
        id: 'details',
        header: 'Деталі',
        cell: ({ row }) => (
          <PageLink
            to={`/teacher/courses/${row.original.courseId}/students/details?id=${student.id}`}
          >
            <SmallText as="span" $medium $color="inherit">
              Переглянути прогрес
            </SmallText>
          </PageLink>
        ),
      },
    ],
    [student.id]
  );

  const availableCoursesCount = student.courses.filter((course) =>
    statsByCourse.get(course.id)?.analytics?.heatmap.some((row) => row.student_id === student.id)
  ).length;
  const hasMissingData = availableCoursesCount < student.courses.length;
  const hasFailedRequests = analytics.data?.some((entry) => entry.error !== null) ?? false;
  const loadingStats = analytics.isPending && student.courses.length > 0;

  return (
    <>
      <section aria-labelledby="student-courses-heading">
        <SectionHeader>
          <SectionTitle id="student-courses-heading">
            Курси, до яких приєднано студента
          </SectionTitle>
          {student.courses.length > 0 && (
            <Button
              type="button"
              $type="small"
              $bgColor="transparent"
              $txtColor={COLORS.secondaryDark}
              $brColor={COLORS.secondary}
              disabled={analytics.isFetching}
              aria-busy={analytics.isFetching}
              onClick={() => void analytics.refetch({ cancelRefetch: false })}
            >
              <SmallText as="span" $color="inherit">
                Оновити статистику
              </SmallText>
            </Button>
          )}
        </SectionHeader>
        <SmallText $color={COLORS.secondaryDark}>Показано курси, які ви викладаєте.</SmallText>
        {student.courses.length === 0 ? (
          <EmptyMessage>Студента ще не приєднано до ваших курсів.</EmptyMessage>
        ) : (
          <CoursesGrid aria-busy={analytics.isFetching}>
            {student.courses.map((course) => {
              const entry = statsByCourse.get(course.id);
              const data = entry?.analytics;
              const topics = data?.heatmap.find((row) => row.student_id === student.id)?.topics;
              const summary = summarizeTopics(topics);
              const color = STATE_COLORS[summary.state];
              const label = loadingStats
                ? 'Завантажуємо…'
                : topics?.length === 0
                  ? 'Ще немає тем'
                  : STATE_LABELS[summary.state];
              return (
                <CourseCard key={course.id} aria-label={`Курс «${course.title}»`}>
                  <CourseLink
                    to={`/teacher/courses/${course.id}/students/details?id=${student.id}`}
                  >
                    <BlocksElementIcon size={22} color={COLORS.secondaryDark} />
                    <TextBody as="span" $medium $color="inherit">
                      {course.title}
                    </TextBody>
                  </CourseLink>
                  <ProgressRow>
                    <SmallText $color={COLORS.secondaryDark}>
                      Прогрес:{' '}
                      <TextBody as="span" $medium>
                        {summary.average === null
                          ? '—'
                          : `${numberFormat.format(summary.average)}%`}
                      </TextBody>
                    </SmallText>
                    <StatusBadge $color={color}>
                      <StatusDot aria-hidden="true" />
                      <SmallText as="span" $medium $color="inherit">
                        {label}
                      </SmallText>
                    </StatusBadge>
                  </ProgressRow>
                  <CourseFacts>
                    <div>
                      <SmallText as="dt" $color={COLORS.secondaryDark}>
                        Навчальних тем
                      </SmallText>
                      <SmallText as="dd" $medium>
                        {topics?.length ?? '—'}
                      </SmallText>
                    </div>
                    <div>
                      <SmallText as="dt" $color={COLORS.secondaryDark}>
                        Студентів на курсі
                      </SmallText>
                      <SmallText as="dd" $medium>
                        {data?.heatmap.length ?? '—'}
                      </SmallText>
                    </div>
                  </CourseFacts>
                  {entry?.error && (
                    <SmallText role="status" $color={COLORS.status.error}>
                      {entry.error}
                      {data ? ' Показано останні завантажені дані.' : ''}
                    </SmallText>
                  )}
                  {!loadingStats && data && topics === undefined && (
                    <SmallText $color={COLORS.secondaryDark}>
                      Дані цього студента поки відсутні в аналітиці курсу.
                    </SmallText>
                  )}
                </CourseCard>
              );
            })}
          </CoursesGrid>
        )}
      </section>

      {attentionTopics.length > 0 && (
        <AttentionSection
          aria-labelledby="attention-topics-heading"
          aria-busy={analytics.isFetching}
        >
          <SectionTitle id="attention-topics-heading" $color={COLORS.primary}>
            Теми, яким варто приділити увагу
          </SectionTitle>
          <SmallText $color={COLORS.secondaryDark}>
            Розпочаті теми з прогресом нижче {ATTENTION_THRESHOLD}% у ваших курсах.
          </SmallText>
          {loadingStats ? (
            <EmptyState role="status">
              <SmallText $color={COLORS.secondaryDark}>Завантажуємо прогрес студента…</SmallText>
            </EmptyState>
          ) : attentionTopics.length > 0 ? (
            <TableSection role="region" aria-label="Теми студента з низьким прогресом">
              <SimpleTable data={attentionTopics} columns={columns} showHeader />
            </TableSection>
          ) : (
            <EmptyMessage>
              {student.courses.length === 0
                ? 'Для аналізу потрібні курси та дані навчання.'
                : hasMissingData
                  ? 'Даних недостатньо для відображення тем. Спробуйте оновити статистику.'
                  : 'Серед розпочатих тем немає тем із прогресом нижче 60%.'}
            </EmptyMessage>
          )}
          {!loadingStats && (hasMissingData || hasFailedRequests) && (
            <SmallText role="status" $color={COLORS.secondaryDark}>
              {availableCoursesCount === 0
                ? 'Аналітику курсів поки не вдалося отримати. Оновіть статистику.'
                : hasMissingData
                  ? 'Аналітика доступна для частини курсів. Список тем може бути неповним.'
                  : 'Не вдалося оновити частину статистики. Показано останні завантажені дані.'}
            </SmallText>
          )}
        </AttentionSection>
      )}
    </>
  );
}

function StudentProfile({ studentId }: { studentId: number }) {
  const query = useTeacherStudents();
  const student = query.data?.students.find((item) => item.id === studentId);
  if (query.isPending)
    return (
      <EmptyState role="status">
        <TextBody>Завантажуємо дані студента…</TextBody>
      </EmptyState>
    );

  return (
    <>
      {(query.error || query.data?.incomplete) && (
        <Notice role="alert">
          <TextBody>
            {getErrorMessage(
              query.error,
              'Дані завантажено для частини курсів. Список курсів студента може бути неповним.'
            )}
          </TextBody>
          <Button
            type="button"
            $type="small"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <SmallText as="span" $color="inherit">
              Оновити список курсів
            </SmallText>
          </Button>
        </Notice>
      )}
      {!student ? (
        <EmptyMessage>
          {query.error || query.data?.incomplete
            ? 'Наразі не вдалося отримати дані цього студента. Оновіть список курсів.'
            : 'Студента не знайдено серед учасників ваших курсів.'}
        </EmptyMessage>
      ) : (
        <>
          <Identity aria-label="Дані студента">
            <StudentHeading>
              <StudentCardIcon size={28} color={COLORS.secondaryDark} />
              <CardTitle>{student.full_name}</CardTitle>
            </StudentHeading>
            <CopyCell value={student.email} />
          </Identity>
          <StudentOverview key={student.id} student={student} />
        </>
      )}
    </>
  );
}

export default function DetailsStudentsPage() {
  const [params] = useSearchParams();
  const studentId = Number(params.get('id'));
  const validId = Number.isInteger(studentId) && studentId > 0;
  return (
    <AppLayout>
      <Page>
        <BackLink to="/teacher/students/main">
          <ArrowIcon direction="left" size={18} />
          <SmallText as="span" $color="inherit">
            Усі студенти
          </SmallText>
        </BackLink>
        {validId ? (
          <StudentProfile key={studentId} studentId={studentId} />
        ) : (
          <Notice role="alert">
            <TextBody>Некоректне посилання на студента. Оберіть студента зі списку.</TextBody>
          </Notice>
        )}
      </Page>
    </AppLayout>
  );
}

const Page = styled.div`
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
  > section {
    min-width: 0;
  }
`;
const BackLink = styled(Link)`
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: ${COLORS.secondaryDark};
  text-decoration: none;
  &:hover {
    color: ${COLORS.accent};
  }
  &:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 4px;
  }
`;
const Identity = styled.section`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
`;
const StudentHeading = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  svg {
    flex-shrink: 0;
  }
  ${CardTitle} {
    margin: 0;
    overflow-wrap: anywhere;
  }
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 8px;
`;
const SectionTitle = styled(TextBody).attrs({ as: 'h2', $medium: true })``;
const CoursesGrid = styled.div`
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-top: 16px;
  @media (max-width: 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 700px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
const CourseCard = styled.article`
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 14px;
  padding: 20px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 14px;
  background: ${COLORS.lighterBg};
`;
const CourseLink = styled(Link)`
  display: flex;
  align-items: flex-start;
  gap: 9px;
  color: ${COLORS.text};
  text-decoration: none;
  svg {
    flex-shrink: 0;
  }
  span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  &:hover {
    color: ${COLORS.accent};
  }
  &:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 4px;
  }
`;
const ProgressRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
`;
const StatusBadge = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  color: ${({ $color }) => $color};
  border: 1px solid currentColor;
  border-radius: 999px;
  white-space: nowrap;
`;
const StatusDot = styled.span`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
`;
const CourseFacts = styled.dl`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  > div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
`;
const AttentionSection = styled.section`
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 20px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 14px;
  background: ${COLORS.lighterBg};
  @media (max-width: 600px) {
    padding: 16px;
  }
`;
const TableSection = styled.div`
  width: 100%;
  min-width: 0;
  table {
    min-width: 650px;
  }
  tbody td {
    white-space: normal;
  }
  tbody tr:hover {
    cursor: default;
  }
`;
const TopicName = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  span {
    overflow-wrap: anywhere;
  }
`;
const TopicMarker = styled.span`
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  border: 1px solid ${COLORS.secondary};
  border-radius: 50%;
`;
const PageLink = styled(Link)`
  color: ${COLORS.primary};
  text-underline-offset: 3px;
  &:hover {
    color: ${COLORS.accent};
  }
  &:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 4px;
  }
`;
const Notice = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 12px;
  background: ${COLORS.lighterBg};
`;
const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 20px;
  border: 1px dashed ${COLORS.boxShadow};
  border-radius: 12px;
  margin-top: 8px;
`;
