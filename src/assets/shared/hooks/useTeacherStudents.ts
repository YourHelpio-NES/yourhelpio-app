import { useQuery } from '@tanstack/react-query';
import { coursesApi } from '../../../api/courses/courses.api';
import type { CourseEntity, TeacherStudent } from '../../../api/courses/courses.types';
import { useAuthStore } from '../../../store/auth.store';
import { isRateLimited } from '../utils/getErrorMessage';

type StudentCourse = Pick<CourseEntity, 'id' | 'title'>;
export type TeacherStudentWithCourses = TeacherStudent & { courses: StudentCourse[] };

export function useTeacherStudents() {
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    queryKey: ['teacher-students', userId],
    enabled: userId !== undefined,
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const { data } = await coursesApi.getMy(signal);
      const students = new Map<number, TeacherStudentWithCourses>();
      let incomplete = false;

      for (const { id, title } of data.courses) {
        try {
          const { data } = await coursesApi.getStudents(id, signal);
          for (const student of data.students) {
            const entry = students.get(student.id) ?? { ...student, courses: [] };
            entry.courses.push({ id, title });
            students.set(student.id, entry);
          }
        } catch (error) {
          if (signal.aborted || (students.size === 0 && isRateLimited(error))) throw error;
          incomplete = true;
          if (isRateLimited(error)) break;
        }
      }

      return {
        incomplete,
        students: [...students.values()].sort((a, b) =>
          a.full_name.localeCompare(b.full_name, 'uk')
        ),
      };
    },
  });
}
