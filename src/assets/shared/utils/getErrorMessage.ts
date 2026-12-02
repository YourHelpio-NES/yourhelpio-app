import { isAxiosError } from 'axios';

interface ApiErrorResponse {
  error: string;
}

export const isRateLimited = (error: unknown): boolean =>
  isAxiosError(error) && error.response?.status === 429;

export const getErrorMessage = (
  err: unknown,
  fallback = 'Щось пішло не так. Спробуйте ще раз.'
): string => {
  if (isRateLimited(err)) {
    return 'Сервер обмежив кількість запитів. Зачекайте й спробуйте ще раз.';
  }
  if (isAxiosError<ApiErrorResponse>(err)) {
    return err.response?.data?.error ?? fallback;
  }
  return fallback;
};
