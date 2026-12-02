import { useQuery } from '@tanstack/react-query';
import type { CourseEntity } from '../../../api/courses/courses.types';
import { coursesApi } from '../../../api/courses/courses.api';
import { useAuthStore } from '../../../store/auth.store';

const emptyCourses: CourseEntity[] = [];

export const enrolledCoursesKey = (userId: number | undefined) =>
  ['enrolled-courses', userId] as const;

export const useEnrolledCourses = () => {
  const userId = useAuthStore((state) => state.user?.id);
  const query = useQuery({
    queryKey: enrolledCoursesKey(userId),
    queryFn: async () => (await coursesApi.getEnrolled()).data.courses,
    enabled: userId !== undefined,
    staleTime: 30_000,
    retry: false,
  });

  return {
    courses: query.data ?? emptyCourses,
    isLoading: query.isPending,
    error: query.error,
    refetch: query.refetch,
  };
};
