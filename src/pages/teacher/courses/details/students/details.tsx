import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import styled from 'styled-components';
import { coursesApi, teacherAnalyticsApi } from '../../../../../api/courses/courses.api';
import type {
  HeatmapTopicEntry,
  TeacherCourseAnalytics,
} from '../../../../../api/courses/courses.types';
import { BlocksElementIcon } from '../../../../../assets/images/icons/blocks-element-icon';
import { DoneIcon } from '../../../../../assets/images/icons/done-icon';
import { StudentCardIcon } from '../../../../../assets/images/icons/student-card-icon';
import { useCourseStudents } from '../../../../../assets/shared/hooks/useStudentStatusBuckets';
import {
  RANK_LABELS,
  useTeacherDashboard,
} from '../../../../../assets/shared/hooks/useTeacherDashboard';
import { getErrorMessage, isRateLimited } from '../../../../../assets/shared/utils/getErrorMessage';
import { COLORS } from '../../../../../assets/styles/colors';
import { CardTitle, SmallText, TextBody } from '../../../../../assets/styles/typography';
import { SimpleTable } from '../../../../../components/table';
import { useAuthStore } from '../../../../../store/auth.store';
import { CopyCell } from '../../../../../assets/shared/utils/table/student';
import { ArrowIcon } from '../../../../../assets/images/icons/arrow-icon';

type ProgressState = 'completed' | 'in_progress' | 'no_progress' | 'unavailable';

const STATE_LABELS: Record<ProgressState, string> = {
  completed: 'Завершено',
  in_progress: 'У процесі',
  no_progress: 'Без прогресу',
  unavailable: 'Немає даних',
};
const STATE_COLORS: Record<ProgressState, string> = {
  completed: COLORS.status.success,
  in_progress: '#93631C',
  no_progress: COLORS.secondaryDark,
  unavailable: COLORS.secondaryDark,
};
const numberFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });
const ATTENTION_THRESHOLD = 60;

function validProgress(value: number): number | null {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : null;
}

function progressState(value: number | null): ProgressState {
  if (value === null) return 'unavailable';
  if (value >= 100) return 'completed';
  return value > 0 ? 'in_progress' : 'no_progress';
}

function summarizeTopics(topics: HeatmapTopicEntry[] | undefined) {
  const values = topics?.map((topic) => validProgress(topic.progress_pct)) ?? [];
  const hasProgress = values.length > 0 && values.every((value) => value !== null);
  const completed = values.filter((value) => value !== null && value >= 100).length;
  const average = hasProgress
    ? Math.floor(
        (values.reduce<number>((sum, value) => sum + (value ?? 0), 0) / values.length) * 10
      ) / 10
    : null;

  const state: ProgressState = !hasProgress
    ? 'unavailable'
    : completed === values.length
      ? 'completed'
      : values.some((value) => value !== null && value > 0)
        ? 'in_progress'
        : 'no_progress';
  return { total: values.length, completed, average, state };
}

function StatusBadge({ state, label }: { state: ProgressState; label?: string }) {
  return (
    <Badge $color={STATE_COLORS[state]}>
      <StatusDot aria-hidden="true" />
      <SmallText as="span" $medium $color={STATE_COLORS[state]}>
        {label ?? STATE_LABELS[state]}
      </SmallText>
    </Badge>
  );
}

function ProgressBar({ value, label }: { value: number | null; label: string }) {
  if (value === null) return null;
  return (
    <ProgressTrack
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <ProgressFill $value={value} $complete={value >= 100} />
    </ProgressTrack>
  );
}

function StudentTopicsTable({
  courseId,
  topics,
  variant = 'overview',
}: {
  courseId: number;
  topics: HeatmapTopicEntry[];
  variant?: 'overview' | 'attention';
}) {
  const columns = useMemo<ColumnDef<HeatmapTopicEntry>[]>(() => {
    const titleColumn: ColumnDef<HeatmapTopicEntry> = {
      accessorKey: 'topic_title',
      header: 'Тема',
      cell: ({ row }) => (
        <TopicLink to={`/teacher/courses/${courseId}/topics/details?id=${row.original.topic_id}`}>
          <TextBody as="span" $medium $color="inherit">
            {row.original.topic_title}
          </TextBody>
        </TopicLink>
      ),
    };
    const progressColumn: ColumnDef<HeatmapTopicEntry> = {
      accessorKey: 'progress_pct',
      header: 'Прогрес',
      cell: ({ row }) => {
        const value = validProgress(row.original.progress_pct);
        return (
          <TopicProgress>
            <PercentageLine>
              <TextBody as="span">
                {value === null ? '—' : `${numberFormat.format(value)}%`}
              </TextBody>
              {value !== null && value >= 100 && (
                <span aria-hidden="true">
                  <DoneIcon size={18} color={COLORS.status.success} />
                </span>
              )}
            </PercentageLine>
            <ProgressBar value={value} label={`Прогрес за темою «${row.original.topic_title}»`} />
          </TopicProgress>
        );
      },
    };
    if (variant === 'attention') {
      return [
        titleColumn,
        progressColumn,
        {
          id: 'details',
          header: 'Дія',
          cell: ({ row }) => (
            <PageLink
              to={`/teacher/courses/${courseId}/topics/details?id=${row.original.topic_id}`}
            >
              <SmallText as="span" $medium $color="inherit">
                Деталі теми
              </SmallText>
            </PageLink>
          ),
        },
      ];
    }
    return [
      {
        id: 'number',
        header: '№',
        cell: ({ row }) => <SmallText $color={COLORS.secondaryDark}>{row.index + 1}.</SmallText>,
      },
      titleColumn,
      {
        id: 'state',
        header: 'Стан',
        cell: ({ row }) => {
          const state = progressState(validProgress(row.original.progress_pct));
          return (
            <TopicState $color={STATE_COLORS[state]}>
              <StatusDot aria-hidden="true" />
              <SmallText as="span" $color={STATE_COLORS[state]}>
                {STATE_LABELS[state]}
              </SmallText>
            </TopicState>
          );
        },
      },
      progressColumn,
    ];
  }, [courseId, variant]);

  return (
    <TableSection
      role="region"
      aria-label={
        variant === 'overview' ? 'Прогрес студента за темами' : 'Теми, яким варто приділити увагу'
      }
    >
      <SimpleTable
        data={topics}
        columns={columns}
        showHeader={variant === 'overview'}
        getRowId={(row) => row.topic_id}
      />
    </TableSection>
  );
}

type OtherCourse = {
  id: number;
  title: string;
  studentsCount: number;
  analytics: TeacherCourseAnalytics | null;
};

function OtherStudentCourses({ courseId, studentId }: { courseId: number; studentId: number }) {
  const userId = useAuthStore((state) => state.user?.id);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['student-other-teacher-courses', userId, courseId, studentId],
    enabled: userId !== undefined,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const { data } = await coursesApi.getMy(signal);
      const otherCourses: OtherCourse[] = [];
      let incomplete = false;

      for (const course of data.courses.filter((item) => item.id !== courseId)) {
        try {
          const students = await client.fetchQuery({
            queryKey: ['course-students', userId, course.id],
            queryFn: async ({ signal: rosterSignal }) =>
              (await coursesApi.getStudents(course.id, rosterSignal)).data.students,
            staleTime: 30_000,
            retry: false,
          });
          signal.throwIfAborted();
          if (!students.some((student) => student.id === studentId)) continue;
          const entry: OtherCourse = {
            id: course.id,
            title: course.title,
            studentsCount: students.length,
            analytics: null,
          };
          otherCourses.push(entry);
          entry.analytics = await client.fetchQuery({
            queryKey: ['teacher-analytics', userId, course.id],
            queryFn: async ({ signal: analyticsSignal }) =>
              (await teacherAnalyticsApi.getCourseAnalytics(course.id, analyticsSignal)).data,
            staleTime: 30_000,
            retry: false,
          });
          signal.throwIfAborted();
        } catch (error) {
          signal.throwIfAborted();
          incomplete = true;
          if (isRateLimited(error)) break;
        }
      }
      return { courses: otherCourses, incomplete };
    },
  });

  return (
    <Sidebar aria-labelledby="other-courses-heading" aria-busy={query.isFetching}>
      <SectionHeading id="other-courses-heading">Інші курси студента</SectionHeading>
      <SmallText $color={COLORS.secondaryDark}>
        Курси, які ви викладаєте та до яких приєднано студента.
      </SmallText>
      {query.isPending && (
        <EmptyState role="status">
          <SmallText $color={COLORS.secondaryDark}>Завантажуємо інші курси…</SmallText>
        </EmptyState>
      )}
      {query.isError && (
        <Notice role="alert">
          <TextBody>{getErrorMessage(query.error, 'Не вдалося завантажити інші курси.')}</TextBody>
          <TextButton
            type="button"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <SmallText as="span" $color="inherit">
              Спробувати ще раз
            </SmallText>
          </TextButton>
        </Notice>
      )}
      {query.isSuccess && query.data.courses.length === 0 && !query.data.incomplete && (
        <EmptyState>
          <SmallText $color={COLORS.secondaryDark}>
            Студент ще не приєднався до інших ваших курсів.
          </SmallText>
        </EmptyState>
      )}
      <CourseList>
        {query.data?.courses.map((course) => {
          const topics = course.analytics?.heatmap.find(
            (row) => row.student_id === studentId
          )?.topics;
          const summary = summarizeTopics(topics);
          return (
            <OtherCourseCard key={course.id}>
              <CourseTitleLink
                to={`/teacher/courses/${course.id}/students/details?id=${studentId}`}
              >
                <BlocksElementIcon size={22} color={COLORS.secondaryDark} />
                <TextBody as="span" $medium $color="inherit">
                  {course.title}
                </TextBody>
              </CourseTitleLink>
              <CourseProgressLine>
                <SmallText $color={COLORS.secondaryDark}>
                  Прогрес{' '}
                  <SmallText as="span" $medium>
                    {summary.average === null ? '—' : `${numberFormat.format(summary.average)}%`}
                  </SmallText>
                </SmallText>
                <StatusBadge
                  state={summary.state}
                  label={topics?.length === 0 ? 'Ще немає тем' : undefined}
                />
              </CourseProgressLine>
              <ProgressBar
                value={summary.average}
                label={`Прогрес студента за курсом «${course.title}»`}
              />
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
                    {course.studentsCount}
                  </SmallText>
                </div>
              </CourseFacts>
              {topics === undefined && (
                <SmallText $color={COLORS.secondaryDark}>
                  Прогрес за цим курсом поки недоступний.
                </SmallText>
              )}
            </OtherCourseCard>
          );
        })}
      </CourseList>
      {query.data?.incomplete && (
        <Notice role="status">
          <SmallText $color={COLORS.secondaryDark}>
            Частину даних не вдалося завантажити. Список може бути неповним.
          </SmallText>
          <TextButton
            type="button"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <SmallText as="span" $color="inherit">
              Оновити інші курси
            </SmallText>
          </TextButton>
        </Notice>
      )}
    </Sidebar>
  );
}

function StudentDetails({ courseId, studentId }: { courseId: number; studentId: number }) {
  const studentsQuery = useCourseStudents(courseId);
  const analytics = useTeacherDashboard(courseId);
  const student = studentsQuery.students.find((item) => item.id === studentId);
  if (studentsQuery.isLoading)
    return (
      <EmptyState role="status">
        <SmallText $color={COLORS.secondaryDark}>Завантажуємо дані студента…</SmallText>
      </EmptyState>
    );
  if (studentsQuery.error && !student) {
    return (
      <Notice role="alert">
        <TextBody>
          {getErrorMessage(studentsQuery.error, 'Не вдалося завантажити студента.')}
        </TextBody>
        <TextButton
          type="button"
          disabled={studentsQuery.isFetching}
          onClick={() => void studentsQuery.refetch()}
        >
          <SmallText as="span" $color="inherit">
            Спробувати ще раз
          </SmallText>
        </TextButton>
      </Notice>
    );
  }
  if (!student)
    return (
      <EmptyState>
        <SmallText $color={COLORS.secondaryDark}>
          Студента не знайдено серед учасників цього курсу.
        </SmallText>
      </EmptyState>
    );

  const topics = analytics.data?.heatmap.find((row) => row.student_id === studentId)?.topics;
  const gradeInfo = analytics.data?.grade_vs_rank.find((row) => row.student_id === studentId);
  const summary = summarizeTopics(topics);
  const grade =
    summary.total > 0 && gradeInfo && Number.isFinite(gradeInfo.grade) ? gradeInfo.grade : null;
  const attentionTopics = (topics ?? [])
    .filter((topic) => {
      const value = validProgress(topic.progress_pct);
      return value !== null && value > 0 && value < ATTENTION_THRESHOLD;
    })
    .sort((a, b) => a.progress_pct - b.progress_pct);
  const zeroProgressCount =
    topics?.filter((topic) => validProgress(topic.progress_pct) === 0).length ?? 0;
  const loadingAnalytics = analytics.isLoading && !analytics.data;

  return (
    <Page>
      <Identity>
        <IdentityMain>
          <Avatar aria-hidden="true">
            <StudentCardIcon size={28} color={COLORS.accent} />
          </Avatar>
          <IdentityText>
            <StudentName>{student.full_name}</StudentName>

            <CopyCell value={student.email} />
          </IdentityText>
        </IdentityMain>
        <StatusBadge
          state={summary.state}
          label={
            loadingAnalytics
              ? 'Завантажуємо прогрес…'
              : topics?.length === 0
                ? 'Ще немає тем'
                : undefined
          }
        />
      </Identity>
      {studentsQuery.error && (
        <Notice role="alert">
          <SmallText $color={COLORS.secondaryDark}>
            Не вдалося оновити дані студента. Відображено останні завантажені дані.
          </SmallText>
          <TextButton
            type="button"
            disabled={studentsQuery.isFetching}
            onClick={() => void studentsQuery.refetch()}
          >
            <SmallText as="span" $color="inherit">
              Оновити дані студента
            </SmallText>
          </TextButton>
        </Notice>
      )}
      {analytics.error && (
        <Notice role="alert">
          <TextBody>
            {getErrorMessage(analytics.error, 'Не вдалося завантажити аналітику студента.')}
          </TextBody>
          {analytics.data && (
            <SmallText $color={COLORS.secondaryDark}>
              Відображено останні завантажені дані.
            </SmallText>
          )}
          <TextButton
            type="button"
            disabled={analytics.isLoading}
            onClick={() => void analytics.refetch({ cancelRefetch: false })}
          >
            <SmallText as="span" $color="inherit">
              Оновити аналітику
            </SmallText>
          </TextButton>
        </Notice>
      )}
      <SummaryGrid aria-label="Підсумок навчання" aria-busy={loadingAnalytics}>
        <SummaryCard>
          <TextBody $color={COLORS.secondaryDark}>Прогрес за курсом</TextBody>
          <TextBody $medium>
            {summary.average === null ? '—' : `${numberFormat.format(summary.average)}%`}
          </TextBody>
          <ProgressBar value={summary.average} label="Загальний прогрес студента за курсом" />
          <SmallText $color={COLORS.secondaryDark}>
            {loadingAnalytics
              ? 'Завантажуємо прогрес…'
              : summary.total > 0
                ? `${summary.completed} з ${summary.total} тем завершено`
                : topics?.length === 0
                  ? 'У курсі ще немає схвалених тем.'
                  : 'Прогрес поки недоступний.'}
          </SmallText>
        </SummaryCard>
        <SummaryCard>
          <TextBody $color={COLORS.secondaryDark}>Розрахункова оцінка</TextBody>
          <TextBody $medium>
            {grade === null ? (
              '—'
            ) : (
              <>
                {numberFormat.format(grade)} <MetricUnit>/ 5</MetricUnit>
              </>
            )}
          </TextBody>
          <SmallText $color={COLORS.secondaryDark}>
            {grade === null
              ? 'З’явиться разом із даними навчання.'
              : 'Розрахована за набраними балами.'}
          </SmallText>
        </SummaryCard>
        <SummaryCard>
          <TextBody $color={COLORS.secondaryDark}>Ранг студента</TextBody>
          <RankValue>
            {summary.total > 0 && gradeInfo
              ? (RANK_LABELS[gradeInfo.rank] ?? 'Невідомий ранг')
              : '—'}
          </RankValue>
          <SmallText $color={COLORS.secondaryDark}>Найвищий ранг серед тем курсу.</SmallText>
        </SummaryCard>
      </SummaryGrid>
      <MainGrid>
        <section aria-labelledby="topic-progress-heading" aria-busy={loadingAnalytics}>
          <SectionHeader>
            <TextBody $label id="topic-progress-heading">
              Прогрес за темами
            </TextBody>
          </SectionHeader>
          {loadingAnalytics ? (
            <EmptyState role="status">
              <SmallText $color={COLORS.secondaryDark}>Завантажуємо прогрес за темами…</SmallText>
            </EmptyState>
          ) : topics === undefined ? (
            <EmptyState>
              <SmallText $color={COLORS.secondaryDark}>
                Дані про прогрес за темами цього студента поки недоступні.
              </SmallText>
            </EmptyState>
          ) : topics.length === 0 ? (
            <EmptyState>
              <TextBody $medium>У курсі ще немає схвалених тем.</TextBody>
              <SmallText $color={COLORS.secondaryDark}>
                Після додавання та схвалення тем тут з’явиться прогрес студента.
              </SmallText>
              <PageLink to={`/teacher/courses/${courseId}/topics`}>
                <SmallText as="span" $color="inherit">
                  Перейти до тем курсу
                </SmallText>
              </PageLink>
            </EmptyState>
          ) : (
            <StudentTopicsTable courseId={courseId} topics={topics} />
          )}
        </section>
        <OtherStudentCourses
          key={`${courseId}-${studentId}`}
          courseId={courseId}
          studentId={studentId}
        />
      </MainGrid>
      {zeroProgressCount < 0 && (
        <AttentionSection aria-labelledby="attention-heading">
          <SectionHeader>
            <SectionHeading id="attention-heading" $accent>
              Теми, яким варто приділити увагу
            </SectionHeading>
            {attentionTopics.length > 0 && <Count>{attentionTopics.length}</Count>}
          </SectionHeader>
          <SmallText $color={COLORS.secondaryDark}>
            Розпочаті теми з прогресом нижче {ATTENTION_THRESHOLD}%. Порядок — від меншого прогресу
            до більшого.
          </SmallText>
          {loadingAnalytics ? (
            <EmptyState role="status">
              <SmallText $color={COLORS.secondaryDark}>Завантажуємо дані…</SmallText>
            </EmptyState>
          ) : topics === undefined ? (
            <EmptyState>
              <SmallText $color={COLORS.secondaryDark}>
                Для цього блоку потрібні дані про прогрес студента.
              </SmallText>
            </EmptyState>
          ) : attentionTopics.length === 0 ? (
            <EmptyState>
              <SmallText $color={COLORS.secondaryDark}>
                {summary.total === 0
                  ? 'Теми для аналізу з’являться після додавання навчальних тем.'
                  : summary.state === 'no_progress'
                    ? 'Набраних балів поки немає. Дані для цього блоку з’являться в процесі навчання.'
                    : 'Серед розпочатих тем немає тем із прогресом нижче 60%.'}
              </SmallText>
            </EmptyState>
          ) : (
            <StudentTopicsTable courseId={courseId} topics={attentionTopics} variant="attention" />
          )}
          {zeroProgressCount > 0 && (
            <SmallText $color={COLORS.secondaryDark}>
              Тем із нульовим прогресом — {zeroProgressCount}. Вони відображені в основній таблиці.
            </SmallText>
          )}
        </AttentionSection>
      )}
    </Page>
  );
}

export default function StudentsDetailsCourseTab() {
  const { courseId } = useParams<{ courseId: string }>();
  const [searchParams] = useSearchParams();
  const id = Number(courseId);
  const studentId = Number(searchParams.get('id'));
  const validCourseId = Number.isInteger(id) && id > 0;
  return (
    <Page>
      <BackLink to={validCourseId ? `/teacher/courses/${id}/students` : '/teacher/courses/main'}>
        <ArrowIcon direction="left" size={16} />
        <SmallText as="span" $color="inherit">
          До списку студентів
        </SmallText>
      </BackLink>
      {!validCourseId || !Number.isInteger(studentId) || studentId <= 0 ? (
        <Notice role="alert">
          <SmallText $color={COLORS.secondaryDark}>
            Некоректне посилання на студента. Оберіть студента зі списку учасників курсу.
          </SmallText>
        </Notice>
      ) : (
        <StudentDetails key={`${id}-${studentId}`} courseId={id} studentId={studentId} />
      )}
    </Page>
  );
}

const Page = styled.div`
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
  color: ${COLORS.text};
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
const Identity = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
`;
const IdentityMain = styled.div`
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 14px;
`;
const Avatar = styled.div`
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 16px;
  background: #ee845a12;
  border: 1px solid ${COLORS.boxShadow};
`;
const IdentityText = styled.div`
  min-width: 0;
`;
const StudentName = styled(CardTitle)`
  margin: 0 0 4px;
  overflow-wrap: anywhere;
`;

const StatusDot = styled.span`
  width: 7px;
  height: 7px;
  flex-shrink: 0;
  border-radius: 50%;
  background: currentColor;
`;
const Badge = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 5px 12px;
  border: 1px solid currentColor;
  border-radius: 999px;
  color: ${({ $color }) => $color};
  white-space: nowrap;
`;
const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: 1.3fr 1fr 1fr;
  gap: 14px;
  @media (max-width: 700px) {
    grid-template-columns: 1fr;
  }
`;
const SummaryCard = styled.div`
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 20px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 16px;
  background: ${COLORS.lighterBg};
`;

const MetricUnit = styled(SmallText).attrs({ as: 'span', $color: COLORS.secondaryDark })``;
const RankValue = styled(TextBody).attrs({ $medium: true })``;
const ProgressTrack = styled.div`
  width: 100%;
  height: 5px;
  overflow: hidden;
  border-radius: 99px;
  background: ${COLORS.boxShadow};
`;
const ProgressFill = styled.div<{ $value: number; $complete: boolean }>`
  width: ${({ $value }) => $value}%;
  height: 100%;
  border-radius: inherit;
  background: ${({ $complete }) => ($complete ? COLORS.status.success : COLORS.accent)};
`;
const MainGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(290px, 1fr);
  align-items: start;
  gap: 28px;
  > section {
    min-width: 0;
  }
  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
`;
const SectionHeading = styled(TextBody).attrs({ as: 'h3', $medium: true })<{ $accent?: boolean }>`
  margin: 0;
  color: ${({ $accent }) => ($accent ? COLORS.primary : COLORS.text)};
`;
const Count = styled(SmallText).attrs({ as: 'span', $color: COLORS.secondaryDark })`
  min-width: 25px;
  padding: 2px 7px;
  border-radius: 7px;
  background: ${COLORS.background};
  color: ${COLORS.secondaryDark};
  text-align: center;
`;
const TableSection = styled.div`
  width: 100%;
  min-width: 0;
  margin-top: 16px;
  table {
    min-width: 530px;
  }
  tbody td {
    white-space: normal;
  }
  tbody tr:hover {
    cursor: default;
  }
`;
const TopicLink = styled(Link)`
  color: ${COLORS.text};
  text-decoration: none;
  overflow-wrap: anywhere;
  &:hover {
    color: ${COLORS.accent};
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  &:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 3px;
  }
`;
const TopicState = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  color: ${({ $color }) => $color};
`;
const TopicProgress = styled.div`
  min-width: 90px;
  display: flex;
  flex-direction: column;
  gap: 7px;
`;
const PercentageLine = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-height: 20px;
  font-variant-numeric: tabular-nums;
  > span {
    display: inline-flex;
    align-items: center;
  }
`;
const Sidebar = styled.aside`
  min-width: 0;
  padding: 22px;
  border-radius: 18px;
  background: ${COLORS.background};
  > ${SectionHeading} {
    margin-bottom: 6px;
  }
  @media (max-width: 600px) {
    padding: 16px;
  }
`;
const CourseList = styled.div`
  display: grid;
  gap: 12px;
  margin-top: 18px;
`;
const OtherCourseCard = styled.article`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 13px;
  background: ${COLORS.lighterBg};
`;
const CourseTitleLink = styled(TopicLink)`
  display: flex;
  align-items: flex-start;
  gap: 9px;
  svg {
    flex-shrink: 0;
  }
  span {
    min-width: 0;
  }
`;
const CourseProgressLine = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
`;
const CourseFacts = styled.dl`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  > div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  dt {
    color: ${COLORS.secondaryDark};
  }
  dd {
    margin: 0;
  }
`;
const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 24px 18px;
  border: 1px dashed ${COLORS.boxShadow};
  border-radius: 12px;
  color: ${COLORS.secondaryDark};
`;
const Notice = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 16px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 12px;
  background: ${COLORS.background};
`;
const TextButton = styled.button`
  padding: 0;
  border: 0;
  background: transparent;
  color: ${COLORS.primary};
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
  &:disabled {
    opacity: 0.6;
    cursor: wait;
  }
  &:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 3px;
  }
`;
const PageLink = styled(Link)`
  color: ${COLORS.primary};
  text-underline-offset: 3px;
  &:hover {
    color: ${COLORS.accent};
  }
  &:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 3px;
  }
`;
const AttentionSection = styled.section`
  padding: 22px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 16px;
  > ${SectionHeader} {
    margin-bottom: 6px;
  }
  > ${EmptyState} {
    margin-top: 16px;
  }
  > ${SmallText}:last-child:not(:first-child) {
    margin-top: 12px;
  }
  @media (max-width: 600px) {
    padding: 16px;
  }
`;
