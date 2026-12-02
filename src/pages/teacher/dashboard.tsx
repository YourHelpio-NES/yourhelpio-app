import AppLayout from '../../components/widgets/app/layout';
import { CardTitle, SmallText, TextBody } from '../../assets/styles/typography';
import { actionEffect, BasicBlock, basicShadow } from '../../components/blocks';
import { COLORS } from '../../assets/styles/colors';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { Button } from '../../components/button';
import { BREAKPOINTS, media } from '../../assets/styles/breakpoints';
import { getColorByPercentage } from '../../assets/shared/utils/color';
import { Select } from '../../components/dropdown';
import { StudentsIcon } from '../../assets/images/icons/students-icon';
import { Divider } from '../notification';

import graphicIcon from '../../assets/images/icons/graphics-icon.png';
import { ArrowIcon } from '../../assets/images/icons/arrow-icon';
import { TableBlock } from '../student/dashboard';
import { useState } from 'react';
import {
  useTeacherCourses,
  useTeacherDashboard,
  RANK_LABELS,
} from '../../assets/shared/hooks/useTeacherDashboard';

export default function DashboardPageTeacher() {
  const navigate = useNavigate();

  const {
    courses,
    isLoading: coursesLoading,
    error: coursesError,
    refetch: refetchCourses,
  } = useTeacherCourses();
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);

  const activeCourseId =
    courses.find(({ id }) => id === selectedCourseId)?.id ?? courses[0]?.id ?? null;

  const {
    isLoading: analyticsLoading,
    error: analyticsError,
    refetch: refetchAnalytics,
    studentsCount,
    averageGrade,
    rankDistribution,
    weakestTopics,
    topFailingQuestions,
    strugglingStudents,
    suspiciousStudents,
    hasTopicProgress,
    hasGradeData,
    averageProgress,
  } = useTeacherDashboard(activeCourseId);

  if (coursesError && courses.length === 0) {
    return (
      <AppLayout>
        <TextBody role="alert">Не вдалося завантажити курси.</TextBody>
        <Button type="button" onClick={() => void refetchCourses()}>
          Спробувати ще раз
        </Button>
      </AppLayout>
    );
  }
  if (courses.length === 0) {
    return (
      <AppLayout loadingState={coursesLoading || (analyticsLoading && !studentsCount)}>
        <TextBody>У вас ще немає створених курсів та статистики</TextBody>
      </AppLayout>
    );
  }

  const dominantRank =
    Object.entries(rankDistribution).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'NOVICE';

  return (
    <AppLayout loadingState={coursesLoading || analyticsLoading}>
      <span className="w-100 d-flex align-items-center gap-3">
        <TextBody $medium>Курс:</TextBody>
        <Select
          value={activeCourseId?.toString() ?? ''}
          onChange={(value) => {
            setSelectedCourseId(Number(value));
          }}
          options={courses.map((course) => ({
            label: course.title,
            value: course.id.toString(),
          }))}
          errorText={courses.length === 0 ? 'Немає доступних курсів' : undefined}
        />
      </span>

      {analyticsError ? (
        <BasicBlock width="100%" $gap={8} className="align-items-start">
          <TextBody role="alert">Не вдалося завантажити аналітику курсу.</TextBody>
          <Button type="button" onClick={() => void refetchAnalytics()}>
            Оновити аналітику
          </Button>
        </BasicBlock>
      ) : (
        <>
          <BasicBlock
            $direction="row"
            className="flex-md-wrap flex-sm-wrap flex-wrap gap-md-3 gap-sm-2"
            width={'100%'}
          >
            <CardItem>
              <div className="d-flex gap-2 align-items-center">
                <StudentsIcon />
                <CardTitle>Студенти</CardTitle>
              </div>

              <CardTitle>{studentsCount}</CardTitle>

              <TextBody>Зараховано на курс</TextBody>

              <Button
                type="button"
                $type="small"
                width="auto"
                $bgColor="transparent"
                $txtColor={COLORS.accent}
                $brColor={COLORS.accent}
                onClick={() => navigate(`/teacher/courses/${activeCourseId}/students`)}
              >
                Переглянути студентів
              </Button>
            </CardItem>

            {hasGradeData && (
              <CardItem>
                <span className="d-flex gap-2 align-items-center">
                  <img src={graphicIcon} alt="graphic-icon" />
                  <CardTitle>Розподіл рангів</CardTitle>
                </span>
                <span className="d-flex gap-1 flex-column align-items-start w-100">
                  {Object.entries(rankDistribution).map(([rank, count]) => (
                    <span key={rank} className="d-flex justify-content-between w-100">
                      <TextBody>{RANK_LABELS[rank]}</TextBody>
                      <TextBody $medium>{count}</TextBody>
                    </span>
                  ))}
                </span>
                <TextBody>
                  Переважний рівень:{' '}
                  <TextBody as="span" $medium>
                    {studentsCount ? RANK_LABELS[dominantRank] : '—'}
                  </TextBody>
                </TextBody>
              </CardItem>
            )}

            <CardItem>
              <CardTitle>Результати навчання</CardTitle>

              {hasTopicProgress ? (
                <>
                  <div className="d-flex flex-column gap-1">
                    <TextBody>Середній прогрес</TextBody>
                    <CardTitle>{averageProgress === null ? '—' : `${averageProgress}%`}</CardTitle>
                  </div>

                  {averageGrade !== null && (
                    <TextBody>
                      Середня оцінка ·{' '}
                      <TextBody as="span" $medium>
                        {averageGrade} / 5
                      </TextBody>
                    </TextBody>
                  )}

                  <Button
                    type="button"
                    $type="small"
                    width="auto"
                    $bgColor="transparent"
                    $txtColor={COLORS.accent}
                    $brColor={COLORS.accent}
                    onClick={() => navigate(`/teacher/courses/${activeCourseId}/analytics`)}
                  >
                    Переглянути аналітику
                  </Button>
                </>
              ) : (
                <>
                  <TextBody>
                    Аналітика поки не містить даних про прогрес студентів за темами.
                  </TextBody>

                  <Button
                    type="button"
                    $type="small"
                    width="auto"
                    $bgColor="transparent"
                    $txtColor={COLORS.accent}
                    $brColor={COLORS.accent}
                    onClick={() => navigate(`/teacher/courses/${activeCourseId}/topics`)}
                  >
                    Переглянути теми курсу
                  </Button>
                </>
              )}
            </CardItem>
          </BasicBlock>

          <BasicBlock
            $direction="row"
            className="flex-md-wrap flex-sm-wrap flex-wrap gap-md-3 gap-sm-2"
            width={'100%'}
          >
            <TableBlock
              $titleColor={COLORS.text}
              $bgColor={'transparent'}
              $brColor={COLORS.secondary}
              $gap={24}
              width="auto"
              className={'align-items-start flex-grow-1'}
            >
              <CardTitle>Прогрес за темами</CardTitle>

              <span className="d-flex flex-column gap-2 w-100">
                {weakestTopics.length === 0 && (
                  <TextBody>Немає даних для аналізу засвоєння тем.</TextBody>
                )}
                {weakestTopics.slice(0, 5).map((item) => (
                  <LineCard
                    className="d-flex justify-content-between align-items-center w-100"
                    key={item.topicId}
                  >
                    <TextBody className="text-nowrap" $medium $color={COLORS.text}>
                      {item.title}
                    </TextBody>
                    <span className="w-auto d-flex align-items-center flex-grow-1">
                      <TextBody $label $color={getColorByPercentage(item.avgProgress)}>
                        {item.avgProgress}%
                      </TextBody>
                    </span>
                    <Button
                      $bgColor={'transparent'}
                      $txtColor={COLORS.secondaryDark}
                      $brColor={COLORS.secondaryDark}
                      width="auto"
                      $type={'small'}
                      onClick={() =>
                        navigate(
                          `/teacher/courses/${activeCourseId}/topics/details?id=${item.topicId}`
                        )
                      }
                    >
                      <SmallText>Деталі</SmallText>
                    </Button>
                  </LineCard>
                ))}
                {topFailingQuestions.length === 0 && (
                  <TextBody>Даних про помилки у відповідях поки немає.</TextBody>
                )}
              </span>
              <Button
                $type="large"
                width="auto"
                $bgColor={'transparent'}
                $txtColor={COLORS.accent}
                $brWidth={'2'}
                onClick={() => navigate(`/teacher/courses/${activeCourseId}/analytics`)}
              >
                <TextBody $medium>Переглянути всі</TextBody>
                <ArrowIcon direction="right" color={COLORS.accent} />
              </Button>
            </TableBlock>

            {topFailingQuestions.length > 0 && (
              <TableBlock
                className="flex-grow-1 align-items-start"
                width="auto"
                $gap={16}
                $bgColor={COLORS.lighterBg}
                $titleColor={COLORS.primary}
              >
                <CardTitle>Запитання з найбільшою кількістю помилок</CardTitle>

                <div className="d-flex flex-column gap-3 w-100">
                  {topFailingQuestions.map((question) => (
                    <LineCard
                      key={question.task_id}
                      className="flex-column align-items-start gap-2"
                    >
                      <TextBody $medium>{question.question}</TextBody>

                      <div className="d-flex flex-wrap gap-3 align-items-center">
                        <TextBody $medium $color={COLORS.status.error}>
                          {question.wrong_rate_pct}% помилок
                        </TextBody>

                        <SmallText>Спроб відповіді · {question.total_attempts}</SmallText>
                      </div>
                    </LineCard>
                  ))}
                </div>
              </TableBlock>
            )}
          </BasicBlock>

          <BasicBlock
            $direction="row"
            className="flex-md-wrap flex-sm-wrap flex-wrap gap-md-3 gap-sm-2"
            width={'100%'}
          >
            {hasGradeData && strugglingStudents.length > 0 && (
              <TableBlock
                $gap={16}
                $bgColor={COLORS.lighterBg}
                $titleColor={COLORS.primary}
                width="auto"
                className="flex-grow-1 align-items-start"
              >
                <CardTitle>Студенти з найнижчими оцінками</CardTitle>

                <div className="d-flex flex-column gap-3 w-100">
                  {strugglingStudents.map((student) => (
                    <div
                      key={student.student_id}
                      className="d-flex flex-wrap justify-content-between align-items-center gap-2 w-100"
                    >
                      <TextBody $medium>{student.student_name}</TextBody>

                      <div className="d-flex align-items-center gap-3">
                        <TextBody $medium>{student.grade} / 5</TextBody>

                        <Button
                          type="button"
                          $type="small"
                          width="auto"
                          $bgColor="transparent"
                          $txtColor={COLORS.accent}
                          $brColor={COLORS.accent}
                          onClick={() =>
                            navigate(
                              `/teacher/courses/${activeCourseId}/students/details?id=${student.student_id}`
                            )
                          }
                        >
                          Переглянути прогрес
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </TableBlock>
            )}

            {suspiciousStudents.length > 0 && (
              <TableBlock
                $gap={16}
                $bgColor={COLORS.lighterBg}
                $titleColor={COLORS.status.warning}
                width="auto"
                className="flex-grow-1"
              >
                <CardTitle>⚠ Потребує перевірки</CardTitle>
                <TextBody>Багато перемикань вкладки при високій оцінці</TextBody>
                <span className="d-flex flex-column gap-2 w-100">
                  {suspiciousStudents.map((s) => (
                    <span key={s.student_id} className="d-flex justify-content-between w-100">
                      <TextBody>{s.student_name}</TextBody>
                      <TextBody $medium>
                        {s.tab_switches} перемикань, {s.grade}/5
                      </TextBody>
                    </span>
                  ))}
                </span>
              </TableBlock>
            )}
          </BasicBlock>
        </>
      )}
    </AppLayout>
  );
}

const CardItem = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  max-width: 25%;
  width: auto;
  gap: 12px;
  padding: 24px;
  background-color: ${COLORS.lighterBg};
  border-radius: 24px;
  ${basicShadow};
  svg,
  img {
    width: 26px;
    height: 26px;
  }
  ${Divider} {
    margin: 8px 0;
  }

  ${media(BREAKPOINTS.xl)} {
    max-width: 30%;
  }
  ${media(BREAKPOINTS.lg)} {
    max-width: 33%;
  }
  ${media(BREAKPOINTS.md)} {
    max-width: 49%;
    padding: 20px;
    svg,
    img {
      width: 20px;
      height: 20px;
    }
  }
  ${media(657)} {
    max-width: 100%;
    width: 100%;
    span[data-type='footer'] {
      flex-direction: row !important;
      gap: 16px !important;
    }
  }
`;

const LineCard = styled.div`
  width: 100%;
  padding: 14px 24px;
  display: flex;
  min-width: 0;
  overflow: hidden;
  gap: 12px;
  ${basicShadow};
  border-radius: 12px;
  background-color: ${COLORS.lighterBg};
  ${actionEffect};
  div {
    margin-top: 1px;
  }
  span {
    display: flex;
    width: 100%;
    flex-wrap: wrap;
    gap: 12px;
    row-gap: 6px;
  }
  ${media(BREAKPOINTS.ml)} {
    padding: 14px 16px;
  }
`;
