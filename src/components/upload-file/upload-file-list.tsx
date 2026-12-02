import styled, { keyframes } from 'styled-components';
import { COLORS } from '../../assets/styles/colors';
import { DoneIcon } from '../../assets/images/icons/done-icon';
import { CloseIcon } from '../../assets/images/icons/close-icon';
import { formatFileSize, getFileIcon } from './functionality';
import type { UploadFile } from './upload.type';
import pdfIcon from '../../assets/images/icons/pdf-file.png';
import docsIcon from '../../assets/images/icons/docs-file.png';
import attachIcon from '../../assets/images/icons/attach-icon.png';
import imageIcon from '../../assets/images/icons/image-icon.png';
import linkIcon from '../../assets/images/icons/link-icon.png';
import { fontType, SmallText } from '../../assets/styles/typography';

export type UploadDisplayFile = Omit<UploadFile, 'status' | 'progress'> & {
  status: UploadFile['status'] | 'queued' | 'processing';
  progress?: number;
};

type UploadFileListProps = {
  files: readonly UploadDisplayFile[];
  onRemove?: (id: string) => void;
  onRetry?: (id: string) => void;
};

const fileIcons = {
  pdf: pdfIcon,
  docs: docsIcon,
  image: imageIcon,
  link: linkIcon,
  generic: attachIcon,
};

const statusLabels: Record<UploadDisplayFile['status'], string> = {
  queued: 'У черзі',
  uploading: 'Завантаження',
  processing: 'Обробляється',
  done: 'Завантажено',
  error: 'Не вдалося завантажити',
};

export default function UploadFileList({ files, onRemove, onRetry }: UploadFileListProps) {
  if (files.length === 0) return null;

  return (
    <List aria-label="Файли для завантаження">
      {files.map((item) => {
        const icon = getFileIcon(item.file);
        const isBusy = item.status === 'uploading' || item.status === 'processing';
        const hasProgress =
          item.status === 'uploading' &&
          typeof item.progress === 'number' &&
          Number.isFinite(item.progress);
        const percentage = hasProgress
          ? Math.max(0, Math.min(100, Math.round(item.progress!)))
          : undefined;
        const isLink = item.file.type === 'text/uri-list';
        const typeLabel = isLink
          ? 'Посилання'
          : item.file.name.split('.').pop()?.toLocaleUpperCase('uk-UA');

        return (
          <FileCard key={item.id} $error={item.status === 'error'}>
            <FileHeader>
              <IconBox>
                <img src={fileIcons[icon]} alt="" />
              </IconBox>

              <FileDetails>
                <Filename title={item.file.name}>{item.file.name}</Filename>
                <Metadata>
                  {isLink ? 'Імпорт за посиланням' : formatFileSize(item.file.size)}
                  {!isLink && typeLabel && <span> · {typeLabel}</span>}
                </Metadata>
              </FileDetails>

              {onRemove && (
                <RemoveButton
                  type="button"
                  aria-label={
                    isBusy ? `Скасувати: ${item.file.name}` : `Прибрати: ${item.file.name}`
                  }
                  title={isBusy ? 'Скасувати' : 'Прибрати зі списку'}
                  onClick={() => onRemove(item.id)}
                >
                  <CloseIcon color={COLORS.secondaryDark} size={16} />
                </RemoveButton>
              )}
            </FileHeader>

            <StatusRow>
              <StatusText $status={item.status}>
                {item.status === 'done' && <DoneIcon color={COLORS.status.success} size={18} />}
                <SmallText>{statusLabels[item.status]}</SmallText>
              </StatusText>
              {percentage !== undefined && <Percentage>{percentage}%</Percentage>}
            </StatusRow>

            {isBusy && (
              <ProgressTrack
                role="progressbar"
                aria-label={`${statusLabels[item.status]}: ${item.file.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percentage}
                aria-valuetext={
                  percentage === undefined ? statusLabels[item.status] : `${percentage}% передано`
                }
              >
                <ProgressFill $percentage={percentage} />
              </ProgressTrack>
            )}

            {item.status === 'processing' && (
              <Hint>Файл передано. Очікуємо завершення обробки.</Hint>
            )}
            {item.status === 'uploading' && percentage === 100 && (
              <Hint>Очікуємо підтвердження від сервера.</Hint>
            )}

            {item.status === 'error' && (
              <ErrorDetails>
                <ErrorText role="alert">
                  {item.error || 'Спробуйте завантажити файл ще раз.'}
                </ErrorText>
                {onRetry && (
                  <RetryButton type="button" onClick={() => onRetry(item.id)}>
                    Спробувати ще раз
                  </RetryButton>
                )}
              </ErrorDetails>
            )}
          </FileCard>
        );
      })}
    </List>
  );
}

const List = styled.ul`
  display: grid;
  gap: 12px;
  width: 100%;
  min-width: 0;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
`;

const FileCard = styled.li<{ $error: boolean }>`
  display: grid;
  gap: 12px;
  min-width: 0;
  padding: 16px;
  border: 1px solid ${({ $error }) => ($error ? COLORS.status.error : COLORS.boxShadow)};
  border-radius: 14px;
  background: ${COLORS.lighterBg};
  color: ${COLORS.text};

  @media (max-width: 480px) {
    padding: 12px;
  }
`;

const FileHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
`;

const IconBox = styled.span`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 48px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 10px;
  background: ${COLORS.background};
  img {
    width: 28px;
    height: 32px;
    object-fit: contain;
  }
`;

const FileDetails = styled.div`
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 4px;

  p {
    ${fontType};
  }
`;

const Filename = styled.p`
  margin: 0;
  overflow-wrap: anywhere;
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.4;
`;

const Metadata = styled.p`
  margin: 0;
  color: ${COLORS.secondaryDark};
  font-size: 0.8125rem;
  line-height: 1.5;
`;

const RemoveButton = styled.button`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  align-self: flex-start;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  &:hover {
    background: ${COLORS.background};
    border-color: ${COLORS.boxShadow};
  }
  &:focus-visible {
    outline: 2px solid ${COLORS.accent};
    outline-offset: 2px;
  }
`;

const StatusRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const StatusText = styled.span<{ $status: UploadDisplayFile['status'] }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: ${({ $status }) => ($status === 'error' ? COLORS.status.error : COLORS.text)};
`;

const Percentage = styled.span`
  font-size: 0.8125rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
`;

const ProgressTrack = styled.div`
  height: 5px;
  overflow: hidden;
  border-radius: 8px;
  background: ${COLORS.background};
`;

const slide = keyframes`
  from { transform: translateX(-100%); }
  to { transform: translateX(300%); }
`;

const ProgressFill = styled.div<{ $percentage?: number }>`
  height: 100%;
  border-radius: inherit;
  background: ${COLORS.accent};
  width: ${({ $percentage }) => ($percentage === undefined ? '35%' : `${$percentage}%`)};
  animation: ${({ $percentage }) => ($percentage === undefined ? slide : 'none')} 1.4s ease-in-out
    infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Hint = styled.p`
  margin: 0;
  color: ${COLORS.secondaryDark};
  font-size: 0.8125rem;
  line-height: 1.5;
`;

const ErrorDetails = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
`;

const ErrorText = styled(Hint)`
  flex: 1 1 200px;
  color: ${COLORS.status.error};
  overflow-wrap: anywhere;
`;

const RetryButton = styled.button`
  padding: 0;
  border: 0;
  background: transparent;
  color: ${COLORS.text};
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
  &:focus-visible {
    outline: 2px solid ${COLORS.accent};
    outline-offset: 3px;
  }
`;
