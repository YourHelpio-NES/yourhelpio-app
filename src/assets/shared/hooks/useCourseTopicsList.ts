import { useQuery } from '@tanstack/react-query';
import type { TopicListItem } from '../../../api/courses/courses.types';
import { coursesApi } from '../../../api/courses/courses.api';
import { useAuthStore } from '../../../store/auth.store';

const emptyTopics: TopicListItem[] = [];

export const courseTopicsKey = (userId: number | undefined, courseId: number) =>
  ['course-topics', userId, courseId] as const;

export const useCourseTopicsList = (courseId: number) => {
  const userId = useAuthStore((state) => state.user?.id);
  const query = useQuery({
    queryKey: courseTopicsKey(userId, courseId),
    queryFn: async ({ signal }) => (await coursesApi.getTopics(courseId, signal)).data,
    enabled: userId !== undefined && Number.isInteger(courseId) && courseId > 0,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  return { ...query, topics: query.data ?? emptyTopics, isLoading: query.isPending };
};
