import styled from 'styled-components';
import { CardTitle, SmallText, TextBody } from '../../../assets/styles/typography';
import { BasicBlock, basicShadow } from '../../../components/blocks';
import AppLayout from '../../../components/widgets/app/layout';
import { COLORS } from '../../../assets/styles/colors';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { GeneralKeywords, ResultStudyingBlock } from '../../../components/topic-details-content';
import { DoneIcon } from '../../../assets/images/icons/done-icon';
import { SparklesIcon } from '../../../assets/images/icons/sparkles-icon';
import { Button } from '../../../components/button';
import { BREAKPOINTS, media } from '../../../assets/styles/breakpoints';
import { LinkTitle } from '../../../components/title-section';
import { useTopicDetailsStudent } from '../../../assets/shared/hooks/useTopicDetails';
import { useEffect } from 'react';
import { useCourseDetailsStudent } from '../../../assets/shared/hooks/useCourseDetailsStudent';
import { useLearningStages } from '../../../assets/shared/hooks/useLearningStages';
import { studyDayLabels, StudyTypeEnumCode } from '../../../assets/shared/constants/topicDays';
import { StudyStatusEnum } from '../../../api/courses/learning-stages.types';
import { useCourseMaterials } from '../../../assets/shared/hooks/useCourseMaterials';
import { useDownloadMaterial } from '../../../assets/shared/hooks/useDownloadCourseMaterial';
import {
  FileIconWrap,
  FileInfo,
  FileList,
  FileTop,
} from '../../../components/upload-file/component';
import { getFileIconByText } from '../../../components/upload-file/functionality';

import pdfIcon from '../../../assets/images/icons/pdf-file.png';
import docsIcon from '../../../assets/images/icons/docs-file.png';
import attachIcon from '../../../assets/images/icons/attach-icon.png';
import imageIcon from '../../../assets/images/icons/image-icon.png';
import linkIcon from '../../../assets/images/icons/link-icon.png';
import { FileUploadIcon } from '../../../assets/images/icons/file-upload-icon';
import { TableBlock } from '../dashboard';

const reviewDateFormatter = new Intl.DateTimeFormat('uk-UA', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

const materialIcons = {
  pdf: pdfIcon,
  docs: docsIcon,
  image: imageIcon,
  link: linkIcon,
};

const materialStatusLabels = {
  pending: 'Обробляється',
  failed: 'Помилка індексації',
};

export default function TopicsDetailsStudentPage() {
  const [searchParams] = useSearchParams();
  const topicId = Number(searchParams.get('id'));
  const hasValidTopicId = Number.isSafeInteger(topicId) && topicId > 0;
  const navigate = useNavigate();

  const { topic: loadedTopic, isLoading: topicLoader, fetchTopic } = useTopicDetailsStudent();

  const { course, fetchCourse, isLoading: courseLoader } = useCourseDetailsStudent();

  const { materials, isLoading: materialLoader, refetch } = useCourseMaterials();
  const { download, isLoading: isDownloading } = useDownloadMaterial();

  const topic = loadedTopic?.id === topicId ? loadedTopic : undefined;
  const courseId = topic?.course_id;
  const topicCourse =
    course && course.course_id === courseId
      ? course.topics.find((item) => item.topic_id === topicId)
      : undefined;

  const stages = useLearningStages({
    currentStage: topicCourse?.stage ?? 0,
    inRemediation: topicCourse?.in_remediation ?? false,
  });

  useEffect(() => {
    if (hasValidTopicId) {
      void fetchTopic(topicId);
    }
  }, [hasValidTopicId, topicId, fetchTopic]);

  useEffect(() => {
    if (courseId !== undefined) {
      void fetchCourse(courseId);
      void refetch(courseId);
    }
  }, [courseId, fetchCourse, refetch]);

  if (!hasValidTopicId || !topic) {
    return (
      <AppLayout loadingState={hasValidTopicId && topicLoader}>
        {!hasValidTopicId && <TextBody>Некоректний ідентифікатор теми.</TextBody>}
        {hasValidTopicId && !topicLoader && <TextBody>Не вдалося завантажити тему.</TextBody>}
      </AppLayout>
    );
  }

  const reviewDate = topicCourse?.next_review ? new Date(topicCourse.next_review) : null;

  const reviewDateLabel =
    reviewDate && Number.isFinite(reviewDate.getTime())
      ? reviewDateFormatter.format(reviewDate)
      : null;

  return (
    <AppLayout loadingState={courseLoader || materialLoader || isDownloading}>
      <WrapBlock>
        <DetailsBlock $gap={24} className="p-0">
          <LinkTitle
            firstTitle={topic.title}
            linkTo={`/student/study-plan?course=${topic.course_id}`}
          />

          <ResultStudyingBlock learningOutcomesArr={topic.passport?.outcomes ?? []} />

          <GeneralKeywords keywordsArr={topic.passport?.keywords ?? []} />
        </DetailsBlock>

        <DetailsBlock $gap={24} className="p-0">
          <TableBlock
            className="align-items-start"
            $bgColor={COLORS.lighterBg}
            $gap={16}
            $titleColor={COLORS.accent}
          >
            <div className="d-flex gap-2 align-items-center">
              <SparklesIcon />
              <CardTitle>Коротко про тему</CardTitle>
            </div>

            <TextBody>{topic.passport?.summary || 'Опис теми ще недоступний.'}</TextBody>
          </TableBlock>

          <TableBlock
            className="align-items-start"
            $bgColor={COLORS.lighterBg}
            $gap={12}
            $titleColor={COLORS.accent}
          >
            <CardTitle>Матеріали курсу</CardTitle>

            {!materialLoader && materials.length === 0 && (
              <SmallText>У курсі поки немає матеріалів.</SmallText>
            )}

            {materials.length > 0 && (
              <FileList className="w-100">
                {materials.map((file) => {
                  const icon = getFileIconByText(file.file_path);
                  const iconSource =
                    icon === 'pdf' || icon === 'docs' || icon === 'image' || icon === 'link'
                      ? materialIcons[icon]
                      : attachIcon;
                  const statusLabel =
                    file.status === 'pending' || file.status === 'failed'
                      ? materialStatusLabels[file.status]
                      : null;

                  return (
                    <FileTop
                      key={file.id}
                      style={{
                        border: `1px solid ${COLORS.boxShadow}`,
                        padding: 8,
                        borderRadius: 8,
                      }}
                    >
                      <FileIconWrap $type={icon} src={iconSource} />

                      <FileInfo>
                        <SmallText $medium>{file.filename}</SmallText>
                        <SmallText $color={COLORS.placeholder}>
                          {new Date(file.uploaded_at).toLocaleDateString('uk-UA')}
                        </SmallText>
                        {statusLabel && <SmallText>{statusLabel}</SmallText>}
                      </FileInfo>

                      {file.status === 'indexed' && (
                        <Button
                          type="button"
                          $bgColor="transparent"
                          $brColor="transparent"
                          width="auto"
                          $brRadius="8"
                          $iconSize={24}
                          $type="small"
                          className="p-0"
                          style={{ transform: 'rotate(180deg)' }}
                          aria-label={`Завантажити ${file.filename}`}
                          disabled={isDownloading}
                          onClick={() => download(topic.course_id, file.id, file.filename)}
                        >
                          <FileUploadIcon color={COLORS.placeholder} size={20} />
                        </Button>
                      )}
                    </FileTop>
                  );
                })}
              </FileList>
            )}
          </TableBlock>
        </DetailsBlock>
      </WrapBlock>

      <DetailsBlock $gap={24} $titleColor={COLORS.accent} className="px-0">
        <CardTitle>Етапи навчання</CardTitle>

        {!courseLoader && !topicCourse && (
          <TextBody>Прогрес і етапи цієї теми поки недоступні.</TextBody>
        )}

        {topicCourse && (
          <>
            <TableBlock className="align-items-start w-100" $bgColor={COLORS.lighterBg} $gap={6}>
              <div className="d-flex w-100 flex-wrap justify-content-between gap-2">
                <TextBody $medium>Прогрес теми</TextBody>
                <TextBody $medium>{topicCourse.progress_pct}%</TextBody>
              </div>

              <progress
                className="w-100"
                aria-label="Прогрес теми"
                value={topicCourse.progress_pct}
                max={100}
                style={{ accentColor: COLORS.primaryShadow }}
              />

              <span className="d-flex flex-column gap-1">
                <TextBody>
                  Набрано балів: <b>{topicCourse.current_score}</b>
                </TextBody>
                {topicCourse.topic_completed && (
                  <div className="d-flex gap-2 align-items-center">
                    <DoneIcon size={18} color={COLORS.status.success} />
                    <SmallText $medium>Тему завершено</SmallText>
                  </div>
                )}
                {!topicCourse.topic_completed && reviewDateLabel && (
                  <SmallText>
                    Заплановане повторення:{' '}
                    <time dateTime={topicCourse.next_review ?? undefined}>{reviewDateLabel}</time>
                  </SmallText>
                )}
                {!topicCourse.topic_completed && !reviewDateLabel && (
                  <SmallText>Дату повторення ще не заплановано.</SmallText>
                )}
              </span>
            </TableBlock>

            {stages.length === 0 && <SmallText>Етапи навчання ще недоступні.</SmallText>}

            <StageList>
              {stages.map((item) => {
                const isCompleted = item.status === StudyStatusEnum.COMPLETED;
                const isCurrent =
                  !topicCourse.topic_completed && item.status === StudyStatusEnum.IN_PROGRESS;

                let statusLabel = 'Не пройдено';
                if (isCompleted) {
                  statusLabel = 'Виконано';
                } else if (isCurrent) {
                  statusLabel = 'Поточний етап';
                } else if (!topicCourse.topic_completed) {
                  statusLabel = 'Попереду';
                }

                return (
                  <StageCard
                    key={`${item.day}-${item.module}-${item.type}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className="flex-wrap gap-3"
                    style={isCurrent ? { borderColor: COLORS.accent } : undefined}
                  >
                    <StageInfo>
                      <TextBody $label>{studyDayLabels[item.day]}</TextBody>
                      <span>
                        <TextBody>{item.module}</TextBody>
                        <TextBody>—</TextBody>
                        <TextBody $medium>{StudyTypeEnumCode[item.type]}</TextBody>
                      </span>
                    </StageInfo>

                    <div className="d-flex flex-wrap align-items-center gap-1">
                      {isCompleted && <DoneIcon size={22} color={COLORS.status.success} />}

                      <TextBody $medium $color={isCurrent ? COLORS.accent : undefined}>
                        {statusLabel}
                      </TextBody>

                      {isCurrent && (
                        <Button
                          type="button"
                          $type="large"
                          width="auto"
                          $bgColor={COLORS.accent}
                          $txtColor={COLORS.background}
                          className="py-2"
                          onClick={() =>
                            navigate(`/student/study-session/studying?topicId=${topicId}`)
                          }
                        >
                          <TextBody $medium>До сесії</TextBody>
                        </Button>
                      )}
                    </div>
                  </StageCard>
                );
              })}
            </StageList>
          </>
        )}
      </DetailsBlock>
    </AppLayout>
  );
}

const StageList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  width: 100%;
`;

export const StageInfo = styled.div`
  flex: 1;
  min-width: 0;

  display: flex;
  flex-direction: column;
  gap: 6px;

  span {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;

    overflow-wrap: anywhere;
    word-break: break-word;
  }
`;

export const StageCard = styled.div`
  flex: 0 1 calc(50% - 8px);
  min-width: 0;

  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;

  padding: 20px 24px;

  border-radius: 16px;
  border: 1px solid ${COLORS.secondary};

  ${basicShadow};

  ${media(BREAKPOINTS.ml)} {
    flex-direction: column;
    align-items: stretch;
  }

  ${media(BREAKPOINTS.xs)} {
    flex-basis: 100%;
    flex-direction: column;
    align-items: stretch;
  }

  ${Button} {
    padding: 9px 20px;
    flex-shrink: 0;

    ${media(BREAKPOINTS.sm)} {
      width: 100%;
      padding: 6px 16px;
    }
  }

  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;

    width: 5px;
    height: 100%;

    background: ${COLORS.accent};

    transform: scaleY(0);
    transform-origin: top;

    transition: transform 0.4s ease;
  }

  &:hover::before {
    transform: scaleY(1);
  }
`;

const DetailsBlock = styled(BasicBlock)<{ $titleColor?: string }>`
  border-radius: 12px;
  ${CardTitle} {
    color: ${({ $titleColor }) => $titleColor ?? COLORS.text};
  }
  padding: 24px;
`;

const WrapBlock = styled.div`
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 24px;

  ${DetailsBlock} {
    flex-grow: 1;
  }

  ${media(BREAKPOINTS.sm)} {
    flex-wrap: wrap;
  }
`;
