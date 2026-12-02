import styled from 'styled-components';
import { COLORS } from '../../../../assets/styles/colors';
import type { MaterialStatus } from '../../../../api/courses/details.types';
import pdfIcon from '../../../../assets/images/icons/pdf-file.png';
import docsIcon from '../../../../assets/images/icons/docs-file.png';
import attachIcon from '../../../../assets/images/icons/attach-icon.png';
import { useQuery } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { courseContentApi } from '../../../../api/courses/course-content.api';
import { useAuthStore } from '../../../../store/auth.store';
import { getErrorMessage } from '../../../../assets/shared/utils/getErrorMessage';
import { CardTitle, fontType, SmallText, TextBody } from '../../../../assets/styles/typography';
import { BasicBlock } from '../../../../components/blocks';
import { Button } from '../../../../components/button';
import { FileUpload } from '../../../../components/upload-file/component';
import SuggestedTopics from './suggested-topics';

export default function CourseMaterialsTab() {
  const courseId = useOutletContext<number>();
  return <CourseMaterials key={courseId} courseId={courseId} />;
}

function CourseMaterials({ courseId }: { courseId: number }) {
  const userId = useAuthStore((state) => state.user?.id);
  const queryKey = ['teacher-course-materials', userId, courseId];
  const materials = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const { data } = await courseContentApi.getMaterials(courseId, signal);
      return data.materials;
    },
    retry: false,
    retryOnMount: false,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return (
    <BasicBlock width="100%" $gap={28} className="p-3 rounded-4">
      <BasicBlock width="100%" $gap={12} className="align-items-start">
        <CardTitle>Матеріали курсу</CardTitle>
        <FileUpload courseId={courseId} />

        <MaterialsSection aria-labelledby="uploaded-materials-title">
          <ListHeader>
            <HeadingGroup>
              <TextBody $medium>Завантажені матеріали</TextBody>
              {materials.data && (
                <Count aria-label={`Кількість файлів: ${materials.data.length}`}>
                  {materials.data.length}
                </Count>
              )}
            </HeadingGroup>
            <RefreshButton
              type="button"
              $type="small"
              $bgColor="transparent"
              $txtColor={COLORS.text}
              $brColor={COLORS.secondary}
              disabled={materials.isFetching}
              onClick={() => void materials.refetch()}
            >
              <TextBody>{materials.isFetching ? 'Оновлюємо…' : 'Оновити матеріали'}</TextBody>
            </RefreshButton>
          </ListHeader>

          {materials.isPending && <ListMessage role="status">Завантажуємо матеріали…</ListMessage>}
          {materials.isError && (
            <ListMessage role="alert">
              {getErrorMessage(
                materials.error,
                'Не вдалося завантажити матеріали. Спробуйте оновити список.'
              )}
            </ListMessage>
          )}
          {materials.isSuccess && materials.data.length === 0 && (
            <EmptyState>
              <TextBody $medium>Тут з’являться матеріали курсу</TextBody>
              <TextBody $color={COLORS.secondaryDark}>
                Завантажте PDF або DOCX у блоці вище.
              </TextBody>
            </EmptyState>
          )}

          {!!materials.data?.length && (
            <MaterialList>
              {materials.data.map((material) => {
                const extension = material.filename.split('.').pop()?.toLowerCase();
                const icon =
                  extension === 'pdf' ? pdfIcon : extension === 'docx' ? docsIcon : attachIcon;
                const uploadedDate = material.uploaded_at ? new Date(material.uploaded_at) : null;
                const formattedDate =
                  uploadedDate && Number.isFinite(uploadedDate.getTime())
                    ? uploadedDate.toLocaleDateString('uk-UA')
                    : null;
                const status = materialStatuses[material.status];

                return (
                  <MaterialRow key={material.id}>
                    <DocumentIcon aria-hidden="true">
                      <img src={icon} alt="" />
                    </DocumentIcon>

                    <DocumentInfo>
                      <DocumentName title={material.filename}>{material.filename}</DocumentName>
                      <DocumentMeta>
                        {extension && <span>{extension.toUpperCase()}</span>}
                        {'·'}
                        {formattedDate && (
                          <time dateTime={material.uploaded_at}>Додано: {formattedDate}</time>
                        )}
                      </DocumentMeta>
                    </DocumentInfo>

                    <StatusArea>
                      <StatusBadge $color={status.color}>
                        <StatusDot aria-hidden="true" />
                        {status.label}
                      </StatusBadge>
                      <StatusHint>{status.hint}</StatusHint>
                    </StatusArea>
                  </MaterialRow>
                );
              })}
            </MaterialList>
          )}
        </MaterialsSection>
      </BasicBlock>

      <SuggestedTopics courseId={courseId} userId={userId} />
    </BasicBlock>
  );
}

const materialStatuses: Record<MaterialStatus, { label: string; hint: string; color: string }> = {
  pending: {
    label: 'Обробляється',
    hint: 'Очікує завершення індексації',
    color: COLORS.status.warning,
  },
  indexed: {
    label: 'Проіндексовано',
    hint: 'Готовий до використання',
    color: COLORS.status.success,
  },
  failed: {
    label: 'Помилка індексації',
    hint: 'Обробку файла не завершено',
    color: COLORS.status.error,
  },
};

const MaterialsSection = styled.section`
  width: 100%;
  min-width: 0;
  overflow: hidden;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 16px;
  background: ${COLORS.lighterBg};
`;

const ListHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px;
`;

const HeadingGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const Count = styled.span`
  display: inline-grid;
  place-items: center;
  min-width: 26px;
  height: 26px;
  padding: 0 8px;
  border-radius: 8px;
  background: ${COLORS.background};
  color: ${COLORS.secondaryDark};
  font-size: 0.8125rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
`;

const RefreshButton = styled(Button)`
  &:focus-visible {
    outline: 2px solid ${COLORS.accent};
    outline-offset: 2px;
  }
`;

const MaterialList = styled.ul`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const MaterialRow = styled.li`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  padding: 18px 20px;
  border-top: 1px solid ${COLORS.boxShadow};

  @media (max-width: 600px) {
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 10px 12px;
    padding: 16px;
  }
`;

const DocumentIcon = styled.span`
  display: grid;
  place-items: center;
  width: 44px;
  height: 48px;
  border-radius: 10px;
  background: ${COLORS.background};
  img {
    width: 28px;
    height: 32px;
    object-fit: contain;
  }

  @media (max-width: 600px) {
    width: 40px;
    height: 44px;
  }
`;

const DocumentInfo = styled.div`
  min-width: 0;
  display: grid;
  gap: 5px;
`;

const DocumentName = styled.p`
  margin: 0;
  color: ${COLORS.text};
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
`;

const DocumentMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  color: ${COLORS.secondaryDark};
  font-size: 0.8125rem;
  line-height: 1.5;

  ${fontType};
`;

const StatusArea = styled.div`
  display: grid;
  justify-items: end;
  gap: 5px;

  @media (max-width: 600px) {
    grid-column: 2;
    justify-items: start;
  }
`;

const StatusBadge = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  ${fontType};
  padding: 5px 10px;
  border-radius: 8px;
  background: color-mix(in srgb, ${({ $color }) => $color} 12%, ${COLORS.lighterBg});
  color: ${COLORS.text};
  > span {
    color: ${({ $color }) => $color};
  }
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
`;

const StatusDot = styled.span`
  width: 7px;
  height: 7px;
  flex-shrink: 0;
  border-radius: 50%;
  background: currentColor;
`;

const StatusHint = styled(SmallText)`
  color: ${COLORS.secondaryDark};
  font-size: 0.75rem;
  line-height: 1.4;
`;

const ListMessage = styled.p`
  margin: 0;
  padding: 16px 20px;
  color: ${COLORS.text};
  border-top: 1px solid ${COLORS.boxShadow};
`;

const EmptyState = styled.div`
  display: grid;
  gap: 6px;
  padding: 24px 20px;
  border-top: 1px solid ${COLORS.boxShadow};
`;
