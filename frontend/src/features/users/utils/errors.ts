import { apiErrorMessage, isApiError } from '@/lib/api/errors';

const userMessages: Record<string, string> = {
  EMAIL_ALREADY_EXISTS: 'A user with that email address already exists.',
  USER_NOT_FOUND: 'That user could not be found.',
  FORBIDDEN: 'Your account is not permitted to manage users.',
  BAD_REQUEST: 'The backend rejected a user filter or request parameter.',
  VALIDATION_FAILED: 'Check the user details and try again.',
};

export function userServerMessage(error: unknown, fallback: string): string {
  if (!error) return fallback;

  for (const [code, message] of Object.entries(userMessages)) {
    if (isApiError(error, code)) return message;
  }

  return apiErrorMessage(error, fallback);
}
