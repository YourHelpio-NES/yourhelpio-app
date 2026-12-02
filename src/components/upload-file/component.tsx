import styled from 'styled-components';
import UploadFileList from './upload-file-list';
import { ALLOWED_HINT, type UploadFile } from './upload.type';
import { useRef, useState } from 'react';
import { useFileUpload } from '../../assets/shared/hooks/useUploadFIle';
import { SmallText, TextBody } from '../../assets/styles/typography';
import { COLORS } from '../../assets/styles/colors';
import { FileUploadIcon } from '../../assets/images/icons/file-upload-icon';
import { BREAKPOINTS, media } from '../../assets/styles/breakpoints';

const Card = styled.div`
  width: 100%;
  min-width: 0;
  background: ${COLORS.lighterBg};
  border: 0.5px solid rgba(0, 0, 0, 0.12);
  border-radius: 14px;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 16px;
  ${media(BREAKPOINTS.sm)} {
    width: 100%;
  }
`;

const Dropzone = styled.div<{ $dragging: boolean }>`
  background: ${({ $dragging }) =>
    $dragging ? 'rgba(127, 140, 230, 0.2)' : 'rgba(127, 140, 230, 0.07)'};
  border: ${({ $dragging }) =>
    $dragging ? `1.5px dashed ${COLORS.accent}` : `1.5px dashed transparent`};
  border-radius: var(--border-radius-lg, 10px);
  padding: 2rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: center;
  align-items: center;
  cursor: pointer;
  transition:
    background 0.15s,
    border-color 0.15s;

  ${media(BREAKPOINTS.sm)} {
    width: 100%;
  }
`;

const Accent = styled.span`
  color: ${COLORS.accent};
`;

export const FileList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 12px;
`;

export const FileItem = styled.div`
  background: ${COLORS.background};
  border-radius: 10px;
  padding: 10px 12px;
`;

export const FileTop = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
`;

export const FileIconWrap = styled.img<{ $type: string }>`
  width: 36px;
  height: 36px;
  padding: 6px;
  border-radius: 8px;
  background: ${COLORS.lighterBg};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
  color: ${({ $type }) =>
    $type === 'pdf' ? '#D4537E' : $type === 'docs' ? COLORS.status.info : 'rgba(0,0,0,0.4)'};
`;

export const FileInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

export const FileRow = ({ f, onRemove }: { f: UploadFile; onRemove: () => void }) => (
  <UploadFileList files={[f]} onRemove={onRemove} />
);

export const FileUpload = ({ courseId }: { courseId: number }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const { files, dropError, addFiles, removeFile, retryFile } = useFileUpload(courseId);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(Array.from(e.target.files));
    e.target.value = '';
  };

  return (
    <Card>
      <TextBody $medium>Завантаження файлів</TextBody>

      <Dropzone
        $dragging={dragging}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        aria-label="Зона перетягування файлів"
      >
        <FileUploadIcon />
        <TextBody className="text-center" $label>
          Перетягніть файли або <Accent>оберіть</Accent> для завантаження
        </TextBody>
        <SmallText $color={COLORS.secondary}>{ALLOWED_HINT} • менше 50 МБ</SmallText>
      </Dropzone>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.docx"
        style={{ display: 'none' }}
        onChange={handleInputChange}
      />

      {dropError && <SmallText $color={COLORS.status.error}>{dropError}</SmallText>}

      <UploadFileList files={files} onRemove={removeFile} onRetry={retryFile} />

      <SmallText $color={COLORS.secondaryDark}>
        Після завантаження файл обробляється. Статус індексації відображається у списку матеріалів
        курсу.
      </SmallText>
    </Card>
  );
};
