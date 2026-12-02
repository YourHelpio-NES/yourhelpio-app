import { axiosInstance } from '../axios-instance';

export const questionCategories = {
  theory: 'Теорія',
  practice: 'Практика',
  clarification: 'Уточнення',
} as const;

export interface CourseQuestion {
  id: number;
  student_name: string;
  category: keyof typeof questionCategories;
  question: string;
  answer: string | null;
}

interface ChatSession {
  session_id: string;
  first_question: string;
}
export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}
interface Recommendation {
  course_id: number;
  title: string;
  description: string;
  reason: string;
}
interface ResultGroup {
  topic_id: number;
  topic_title: string;
  tasks: {
    question: string;
    student_answer: unknown;
    correct_answer: unknown;
    is_correct: boolean;
    score_earned: number;
    explanation: string | null;
    feedback: string | null;
  }[];
}

export const learningApi = {
  questions: (id: number, page: number, signal: AbortSignal) =>
    axiosInstance.get<{ questions: CourseQuestion[]; has_next: boolean }>(
      `/courses/${id}/questions`,
      {
        params: { page },
        signal,
      }
    ),
  askTeacher: (id: number, question: string, category: string) =>
    axiosInstance.post(`/courses/${id}/questions`, { question, category }),
  answerStudent: (id: number, questionId: number, answer: string) =>
    axiosInstance.patch(`/courses/${id}/questions/${questionId}/answer`, { answer }),
  chatSessions: (id: number, page: number, signal: AbortSignal) =>
    axiosInstance.get<{ sessions: ChatSession[]; per_page: number }>(
      `/courses/${id}/chat/sessions`,
      { params: { page }, signal }
    ),
  chatMessages: (id: number, sessionId: string, signal: AbortSignal) =>
    axiosInstance.get<{ messages: ChatMessage[] }>(
      `/courses/${id}/chat/sessions/${encodeURIComponent(sessionId)}`,
      { signal }
    ),
  askAI: (id: number, sessionId: string | undefined, question: string) =>
    axiosInstance.post<{ answer: string; session_id: string }>(`/courses/${id}/ask`, {
      question,
      session_id: sessionId,
    }),
  findCourses: (answers: Record<string, string>) =>
    axiosInstance.post<{ recommendations: Recommendation[] }>('/course-finder', answers),
  courseResults: (id: number, signal: AbortSignal) =>
    axiosInstance.get<{ results: ResultGroup[] }>(`/analytics/student/courses/${id}/results`, {
      signal,
    }),
};
