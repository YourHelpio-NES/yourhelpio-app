import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { coursesApi, teacherAnalyticsApi } from '../../../api/courses/courses.api';
import type { CourseEntity } from '../../../api/courses/courses.types';
import { courseTopicsKey } from './useCourseTopicsList';
import { useAuthStore } from '../../../store/auth.store';

const emptyCourses: CourseEntity[] = [];
export const teacherCoursesKey = (userId: number | undefined) =>
  ['teacher-courses', userId] as const;

export function useTeacherCourses() {
  const client = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const query = useQuery({
    queryKey: teacherCoursesKey(userId),
    queryFn: async ({ signal }) => {
      const { data } = await coursesApi.getMy(signal);
      const courses: CourseEntity[] = [];

      for (const course of data.courses) {
        const resolvedCourse = { ...course };

        if (course.topics_count == null) {
          try {
            const topics = await client.fetchQuery({
              queryKey: courseTopicsKey(userId, course.id),
              queryFn: async ({ signal: topicsSignal }) =>
                (await coursesApi.getTopics(course.id, topicsSignal)).data,
              staleTime: 30_000,
              retry: false,
            });
            signal.throwIfAborted();
            resolvedCourse.topics_count = topics.length;
          } catch {
            signal.throwIfAborted();
            resolvedCourse.topics_count = null;
          }
        }

        if (course.students_count == null) {
          try {
            const students = await client.fetchQuery({
              queryKey: ['course-students', userId, course.id],
              queryFn: async ({ signal: studentsSignal }) =>
                (await coursesApi.getStudents(course.id, studentsSignal)).data.students,
              staleTime: 30_000,
              retry: false,
            });
            signal.throwIfAborted();
            resolvedCourse.students_count = students.length;
          } catch {
            signal.throwIfAborted();
            resolvedCourse.students_count = null;
          }
        }

        courses.push(resolvedCourse);
      }

      return courses;
    },
    enabled: userId !== undefined,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  return { ...query, courses: query.data ?? emptyCourses, isLoading: query.isPending };
}

export const RANK_LABELS: Record<string, string> = {
  NOVICE: 'Новачок',
  PRACTITIONER: 'Практик',
  EXPERT: 'Експерт',
  GURU: 'Гуру',
};

export const useTeacherDashboard = (courseId: number | null) => {
  const userId = useAuthStore((state) => state.user?.id);
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['teacher-analytics', userId, courseId],
    queryFn: async ({ signal }) =>
      (await teacherAnalyticsApi.getCourseAnalytics(courseId!, signal)).data,
    enabled: userId !== undefined && !!courseId,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const hasTopicProgress = Boolean(data?.heatmap.some((student) => student.topics.length > 0));

  const hasGradeData = hasTopicProgress && Boolean(data?.grade_vs_rank.length);

  const averageProgress = useMemo(() => {
    const topics = data?.heatmap.flatMap((row) => row.topics) ?? [];
    if (!topics.length) return null;
    return Math.round(topics.reduce((sum, topic) => sum + topic.progress_pct, 0) / topics.length);
  }, [data]);

  const studentsCount = data?.heatmap.length ?? 0;

  const gradeDistribution = useMemo(() => {
    if (!data) return [];
    return [1, 2, 3, 4, 5].map((grade) => ({
      grade,
      count: data.grade_vs_rank.filter((s) => Math.round(s.grade) === grade).length,
    }));
  }, [data]);

  const averageGrade = useMemo(() => {
    if (!data || !hasGradeData) return null;

    const sum = data.grade_vs_rank.reduce((total, student) => total + student.grade, 0);

    return Math.round((sum / data.grade_vs_rank.length) * 10) / 10;
  }, [data, hasGradeData]);

  const rankDistribution = useMemo(() => {
    const counts: Record<string, number> = { NOVICE: 0, PRACTITIONER: 0, EXPERT: 0, GURU: 0 };
    data?.grade_vs_rank.forEach((s) => {
      counts[s.rank] = (counts[s.rank] ?? 0) + 1;
    });
    return counts;
  }, [data]);

  const weakestTopics = useMemo(() => {
    if (!data || data.heatmap.length === 0) return [];
    const aggregates: Record<number, { title: string; sum: number; count: number }> = {};

    data.heatmap.forEach((row) => {
      row.topics.forEach((t) => {
        if (!aggregates[t.topic_id]) {
          aggregates[t.topic_id] = { title: t.topic_title, sum: 0, count: 0 };
        }
        aggregates[t.topic_id].sum += t.progress_pct;
        aggregates[t.topic_id].count += 1;
      });
    });

    return Object.entries(aggregates)
      .map(([topicId, agg]) => ({
        topicId: Number(topicId),
        title: agg.title,
        avgProgress: Math.round(agg.sum / agg.count),
      }))
      .sort((a, b) => a.avgProgress - b.avgProgress);
  }, [data]);

  const topFailingQuestions = useMemo(() => {
    if (!data) return [];

    return [...data.content_gaps]
      .filter((question) => question.total_attempts > 0 && question.wrong_count > 0)
      .sort((first, second) => second.wrong_rate_pct - first.wrong_rate_pct)
      .slice(0, 5);
  }, [data]);

  const suspiciousEasyQuestions = useMemo(() => {
    if (!data) return [];
    return data.content_gaps.filter((g) => g.difficulty_level === 'L1' && g.wrong_rate_pct > 40);
  }, [data]);

  const strugglingStudents = useMemo(() => {
    if (!data || !hasGradeData) return [];

    return [...data.grade_vs_rank].sort((first, second) => first.grade - second.grade).slice(0, 5);
  }, [data, hasGradeData]);

  const suspiciousStudents = useMemo(() => {
    if (!data) return [];
    return data.grade_vs_rank.filter((s) => s.tab_switches > 10 && s.grade >= 4);
  }, [data]);

  return {
    data,
    isLoading,
    error,
    hasTopicProgress,
    hasGradeData,
    averageProgress,
    studentsCount,
    gradeDistribution,
    averageGrade,
    rankDistribution,
    weakestTopics,
    topFailingQuestions,
    suspiciousEasyQuestions,
    strugglingStudents,
    suspiciousStudents,
    refetch,
  };
};
