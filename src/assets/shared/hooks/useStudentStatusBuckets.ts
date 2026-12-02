import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { HeatmapRow, TeacherStudent } from '../../../api/courses/courses.types';
import { coursesApi } from '../../../api/courses/courses.api';
import { useAuthStore } from '../../../store/auth.store';

export const useStudentStatusBuckets = (heatmap: HeatmapRow[]) => {
  return useMemo(() => {
    if (heatmap.length === 0) return null;

    let notStarted = 0,
      inProgress = 0,
      completed = 0;

    heatmap.forEach((student) => {
      const totalProgress = student.topics.reduce((sum, t) => sum + t.progress_pct, 0);
      const avgProgress = totalProgress / (student.topics.length || 1);

      if (avgProgress === 0) notStarted++;
      else if (avgProgress >= 90) completed++;
      else inProgress++;
    });

    const total = heatmap.length;
    return {
      inProgressPct: Math.round((inProgress / total) * 100),
      completedPct: Math.round((completed / total) * 100),
      notStartedPct: Math.round((notStarted / total) * 100),
    };
  }, [heatmap]);
};

const emptyStudents: TeacherStudent[] = [];

export const useCourseStudents = (courseId: number) => {
  const userId = useAuthStore((state) => state.user?.id);
  const query = useQuery({
    queryKey: ['course-students', userId, courseId],
    queryFn: async ({ signal }) => (await coursesApi.getStudents(courseId, signal)).data.students,
    enabled: userId !== undefined && Number.isInteger(courseId) && courseId > 0,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return { ...query, students: query.data ?? emptyStudents, isLoading: query.isPending };
};
