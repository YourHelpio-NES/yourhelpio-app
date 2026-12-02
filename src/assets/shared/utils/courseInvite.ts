export const getInviteCode = (search: string) =>
  new URLSearchParams(search).get('code')?.trim().toUpperCase() ?? '';

export const courseJoinPath = (code = '') =>
  code ? `/student/courses/join?code=${encodeURIComponent(code)}` : '/student/courses/join';

export const authWithInvite = (path: '/sign-in' | '/sign-up', code: string) =>
  code ? `${path}?code=${encodeURIComponent(code)}` : path;
