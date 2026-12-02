import { teacherCoursesKey, useTeacherCourses } from './useTeacherDashboard';
import { useCallback, useState } from 'react';
import type { CourseProgressResponse } from '../../../api/courses/details.types';
import { coursesApi } from '../../../api/courses/courses.api';
import showToast from '../../../components/toast/show';
import { ToastTypeEnum } from '../constants/custom-toast';
import { getErrorMessage } from '../utils/getErrorMessage';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../../store/auth.store';
import type { CourseEntity } from '../../../api/courses/courses.types';

export const useCourseDetailsStudent = () => {
  const [course, setCourse] = useState<CourseProgressResponse>();
  const [isLoading, setIsLoading] = useState(false);

  const fetchCourse = useCallback(async (id: number) => {
    setIsLoading(true);

    try {
      const { data } = await coursesApi.getDetailsById(id);
      setCourse({
        ...data,
        topics: [...data.topics].sort((a, b) => a.topic_id - b.topic_id),
      });
      return data;
    } catch (err) {
      showToast(
        ToastTypeEnum.ERROR,
        'Помилка завантаження',
        getErrorMessage(err, 'Не вдалося завантажити курс')
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    course,
    isLoading,
    fetchCourse,
  };
};

export const useCourseDetailsTeacher = (courseId: number) => {
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const queryKey = teacherCoursesKey(userId);
  const query = useTeacherCourses();
  const updateCourse = (course: CourseEntity) => {
    queryClient.setQueryData<CourseEntity[]>(queryKey, (courses) =>
      courses?.map((item) => (item.id === course.id ? { ...item, ...course } : item))
    );
  };

  return {
    course: query.data?.find(({ id }) => id === courseId),
    isLoading: query.isPending,
    error: query.error,
    updateCourse,
    refetch: query.refetch,
  };
};
