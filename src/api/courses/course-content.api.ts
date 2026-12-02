import type { AxiosRequestConfig } from 'axios';
import { axiosInstance } from '../axios-instance';
import type { TopicListItem } from './courses.types';
import type { MaterialCourse } from './details.types';

export interface SuggestedTopic {
  id: number;
  title: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  topic_id: number | null;
}

const suggestionsPath = (courseId: number) => `/courses/${courseId}/suggested-topics`;

export const courseContentApi = {
  getMaterials: (courseId: number, signal: AbortSignal) =>
    axiosInstance.get<{ materials: MaterialCourse[] }>(`/courses/${courseId}/materials`, {
      signal,
    }),

  uploadMaterial: (
    courseId: number,
    file: File,
    config?: Pick<AxiosRequestConfig, 'signal' | 'onUploadProgress'>
  ) => {
    const data = new FormData();
    data.append('file', file);
    return axiosInstance.post<{ material: MaterialCourse }>(`/courses/${courseId}/upload`, data, {
      ...config,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getSuggestions: (courseId: number, signal: AbortSignal) =>
    axiosInstance.get<SuggestedTopic[]>(suggestionsPath(courseId), { signal }),

  addSuggestion: (courseId: number, title: string) =>
    axiosInstance.post<SuggestedTopic>(suggestionsPath(courseId), { title }),

  editSuggestion: (courseId: number, id: number, title: string) =>
    axiosInstance.patch<SuggestedTopic>(`${suggestionsPath(courseId)}/${id}`, { title }),

  approveSuggestion: (courseId: number, id: number) =>
    axiosInstance.post<{ suggestion: SuggestedTopic; topic: TopicListItem }>(
      `${suggestionsPath(courseId)}/${id}/approve`
    ),

  rejectSuggestion: (courseId: number, id: number) =>
    axiosInstance.post<SuggestedTopic>(`${suggestionsPath(courseId)}/${id}/reject`),

  approveAllSuggestions: (courseId: number) =>
    axiosInstance.post<{ created: TopicListItem[] }>(`${suggestionsPath(courseId)}/approve-all`),
};
