import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { courseContentApi } from '../../../api/courses/course-content.api';
import { validateFile } from '../../../components/upload-file/functionality';
import { FILE_UPLOAD_CONFIG, type UploadFile } from '../../../components/upload-file/upload.type';
import { getErrorMessage } from '../utils/getErrorMessage';
import { useAuthStore } from '../../../store/auth.store';

export function useFileUpload(courseId: number) {
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [dropError, setDropError] = useState<string | null>(null);
  const controllers = useRef(new Map<string, AbortController>());
  const fileEntries = useRef(new Map<string, UploadFile>());
  const queue = useRef<Promise<void>>(Promise.resolve());
  const client = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);

  useEffect(() => {
    const activeControllers = controllers.current;
    return () => {
      activeControllers.forEach((controller) => controller.abort());
      activeControllers.clear();
    };
  }, [courseId]);

  const updateFile = useCallback((id: string, patch: Partial<UploadFile>) => {
    const entry = fileEntries.current.get(id);
    if (!entry) return;
    fileEntries.current.set(id, { ...entry, ...patch });
    setFiles((previous) => previous.map((file) => (file.id === id ? { ...file, ...patch } : file)));
  }, []);

  const enqueue = useCallback(
    (entry: UploadFile) => {
      const controller = new AbortController();
      controllers.current.set(entry.id, controller);

      queue.current = queue.current.then(async () => {
        if (controller.signal.aborted) return;
        updateFile(entry.id, { status: 'uploading', progress: undefined, error: undefined });

        try {
          await courseContentApi.uploadMaterial(courseId, entry.file, {
            signal: controller.signal,
            onUploadProgress: ({ loaded, total }) => {
              if (controller.signal.aborted) return;
              const progress = total && total > 0 ? Math.round((loaded / total) * 100) : undefined;
              updateFile(entry.id, { progress });
            },
          });
          if (controller.signal.aborted) return;
          updateFile(entry.id, { status: 'done', progress: 100 });
          void client.invalidateQueries({
            queryKey: ['teacher-course-materials', userId, courseId],
          });
        } catch (error) {
          if (!controller.signal.aborted) {
            updateFile(entry.id, {
              status: 'error',
              error: getErrorMessage(error, 'Не вдалося завантажити файл.'),
            });
          }
        } finally {
          if (controllers.current.get(entry.id) === controller) {
            controllers.current.delete(entry.id);
          }
        }
      });
    },
    [client, courseId, updateFile, userId]
  );

  const addFiles = useCallback(
    (incoming: File[]) => {
      if (!Number.isSafeInteger(courseId) || courseId <= 0) {
        setDropError('Спочатку створіть або відкрийте курс.');
        return;
      }
      const errors: string[] = [];
      for (const file of incoming) {
        const error = validateFile(file, FILE_UPLOAD_CONFIG);
        if (error) {
          errors.push(error);
          continue;
        }
        const entry: UploadFile = {
          id: crypto.randomUUID(),
          file,
          status: 'queued',
        };
        fileEntries.current.set(entry.id, entry);
        setFiles((previous) => [...previous, entry]);
        enqueue(entry);
      }
      setDropError(errors.length ? errors.join(' ') : null);
    },
    [courseId, enqueue]
  );

  const removeFile = useCallback((id: string) => {
    controllers.current.get(id)?.abort();
    controllers.current.delete(id);
    fileEntries.current.delete(id);
    setFiles((previous) => previous.filter((file) => file.id !== id));
  }, []);

  const retryFile = useCallback(
    (id: string) => {
      const entry = fileEntries.current.get(id);
      if (entry?.status !== 'error') return;
      updateFile(id, { status: 'queued', progress: undefined, error: undefined });
      enqueue(entry);
    },
    [enqueue, updateFile]
  );

  return { files, dropError, addFiles, removeFile, retryFile };
}
