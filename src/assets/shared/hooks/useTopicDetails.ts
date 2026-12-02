import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../../store/auth.store';
import { useCallback, useState } from 'react';
import { topicsApi } from '../../../api/tasks/tasks.api';
import showToast from '../../../components/toast/show';
import { ToastTypeEnum } from '../constants/custom-toast';
import { getErrorMessage } from '../utils/getErrorMessage';
import type { TopicStudentDetails } from '../../../api/tasks/tasks.types';
import { coursesApi } from '../../../api/courses/courses.api';

export const useTopicDetailsStudent = () => {
  const [topic, setTopic] = useState<TopicStudentDetails>();
  const [isLoading, setIsLoading] = useState(false);

  const fetchTopic = useCallback(async (id: number) => {
    setIsLoading(true);

    try {
      const { data } = await topicsApi.getDetailsById(id);
      setTopic(data);
    } catch (err) {
      showToast(
        ToastTypeEnum.ERROR,
        'Помилка завантаження',
        getErrorMessage(err, 'Не вдалося завантажити тему')
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    topic,
    isLoading,
    fetchTopic,
  };
};

export const useTopicSummary = () => {
  const [summary, setSummary] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchSummary = useCallback(async (topicId: number) => {
    setIsLoading(true);
    try {
      const { data } = await coursesApi.getTopicById(topicId);
      setSummary(data.passport?.summary ?? 'Опис ще формується.');
    } catch {
      setSummary('Не вдалося завантажити опис теми.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { summary, isLoading, fetchSummary };
};

export function useTeacherTopic(courseId: number, topicId: number) {
  const userId = useAuthStore((state) => state.user?.id);
  const validId = Number.isInteger(topicId) && topicId > 0;
  const queryKey = ['teacher-topic', userId, courseId, topicId] as const;
  const query = useQuery({
    queryKey,
    enabled: validId,
    retry: false,
    queryFn: async ({ signal }) => {
      const { data } = await coursesApi.getTopicById(topicId, signal);
      if (data.course_id !== courseId) throw new Error('Topic does not belong to this course');
      return data;
    },
  });

  return { ...query, queryKey, validId };
}
