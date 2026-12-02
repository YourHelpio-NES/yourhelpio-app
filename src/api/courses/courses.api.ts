import { axiosInstance } from '../axios-instance';
import type {
  CourseEntity,
  EnrolledCoursesResponse,
  TeacherCourseAnalytics,
  TeacherStudent,
  TopicListItem,
} from './courses.types';
import type { CourseProgressResponse, StudentMaterialsCourseResponse } from './details.types';

export const coursesApi = {
  getEnrolled: () => axiosInstance.get<EnrolledCoursesResponse>('/courses/enrolled'),

  getDetailsById: (id: number) =>
    axiosInstance.get<CourseProgressResponse>(`/analytics/student/courses/${id}`),

  getStudentMaterials: (courseId: number) =>
    axiosInstance.get<StudentMaterialsCourseResponse>(`/courses/${courseId}/student-materials`),

  downloadMaterial: (courseId: number, materialId: number) =>
    axiosInstance.get(`/courses/${courseId}/materials/${materialId}/download`, {
      responseType: 'blob',
    }),

  searchCourses: (q: string) =>
    axiosInstance.get<{ courses: CourseEntity[] }>('/courses/search', { params: { q } }),

  joinCourse: (courseId: number) => axiosInstance.post(`/courses/${courseId}/join`),

  getMy: (signal?: AbortSignal) =>
    axiosInstance.get<{ courses: CourseEntity[] }>('/courses/my', { signal }),

  getStudents: (courseId: number, signal?: AbortSignal) =>
    axiosInstance.get<{ students: TeacherStudent[] }>(`/courses/${courseId}/students`, { signal }),

  getTopics: (courseId: number, signal?: AbortSignal) =>
    axiosInstance.get<TopicListItem[]>(`/courses/${courseId}/topics`, { signal }),

  getTopicById: (topicId: number, signal?: AbortSignal) =>
    axiosInstance.get<TopicListItem>(`/topics/${topicId}`, { signal }),

  inviteStudent: (courseId: number, email: string) =>
    axiosInstance.post(`/courses/${courseId}/invitations`, { email }),

  retryPassport: (topicId: number) =>
    axiosInstance.post<TopicListItem>(`/topics/${topicId}/passport/retry`),

  approveTopic: (topicId: number) =>
    axiosInstance.post<TopicListItem>(`/topics/${topicId}/approve`),

  updatePassport: (topicId: number, passport: NonNullable<TopicListItem['passport']>) =>
    axiosInstance.put<TopicListItem>(`/topics/${topicId}/passport`, { passport }),

  getQuestionPool: (topicId: number, signal?: AbortSignal) =>
    axiosInstance.get<{ levels: Record<string, { total: number; unused: number }> }>(
      `/topics/${topicId}/pool/status`,
      { signal }
    ),

  generateQuestionPool: (topicId: number) => axiosInstance.post(`/topics/${topicId}/pool/generate`),

  createCourse: (payload: { title: string; description?: string }) =>
    axiosInstance.post<{ course: CourseEntity }>('/courses', payload),

  updateSettings: (
    courseId: number,
    settings: Partial<
      Pick<
        CourseEntity,
        | 'tasks_per_session_base'
        | 'tasks_per_session_express'
        | 'certificate_questions_target'
        | 'target_score'
        | 'time_limit_per_question'
      >
    >
  ) => axiosInstance.patch<{ course: CourseEntity }>(`/courses/${courseId}/settings`, settings),

  createTopic: (courseId: number, payload: { title: string }) =>
    axiosInstance.post<TopicListItem>(`/courses/${courseId}/topics`, payload),
};

export const teacherAnalyticsApi = {
  getCourseAnalytics: (courseId: number, signal?: AbortSignal) =>
    axiosInstance.get<TeacherCourseAnalytics>(`/analytics/teacher/courses/${courseId}`, { signal }),
};
