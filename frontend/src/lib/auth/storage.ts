export const AUTH_TOKEN_KEY = 'parking.auth.token';

function hasWindow(): boolean {
  return typeof window !== 'undefined';
}

export function readAuthToken(): string | null {
  if (!hasWindow()) return null;

  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function writeAuthToken(token: string): void {
  if (!hasWindow()) return;

  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Storage may be disabled; the auth layer will handle unauthenticated requests.
  }
}

export function clearAuthToken(): void {
  if (!hasWindow()) return;

  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
