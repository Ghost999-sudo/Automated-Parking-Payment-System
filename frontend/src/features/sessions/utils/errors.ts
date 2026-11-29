import { apiErrorMessage, isApiError } from '@/lib/api/errors';

const checkInMessages: Record<string, string> = {
  VEHICLE_NOT_FOUND:
    'That vehicle no longer exists in the backend. Refresh the search and try again.',
  PARKING_LOT_NOT_FOUND: 'That parking facility no longer exists. Refresh the facility list.',
  PARKING_LOT_INACTIVE: 'That facility is inactive. Choose an active facility.',
  PARKING_LOT_FULL: 'That facility is full. Choose another facility or try again later.',
  ACTIVE_SESSION_EXISTS:
    'This vehicle already has an active session at this facility. Check the active sessions table before retrying.',
  NO_PRICING_RULE:
    'No active pricing rule applies to this vehicle category at this facility. Update pricing before checking in.',
};

export function checkInServerMessage(error: unknown, fallback: string): string {
  if (!error) return fallback;

  for (const [code, message] of Object.entries(checkInMessages)) {
    if (isApiError(error, code)) return message;
  }

  return apiErrorMessage(error, fallback);
}
