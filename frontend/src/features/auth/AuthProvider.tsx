import { setApiAuthEventHandlers } from '@/lib/api/client';
import { clearAuthToken, readAuthToken, writeAuthToken } from '@/lib/auth/storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { toast } from 'sonner';
import { AuthContext, type AuthStatus } from './authContext';
import { authService } from './services/authService';
import type { AuthUser, LoginCredentials } from './types';

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>(() =>
    readAuthToken() ? 'loading' : 'unauthenticated',
  );
  const [user, setUser] = useState<AuthUser | null>(null);

  const clearSession = useCallback(() => {
    clearAuthToken();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const refresh = useCallback(async () => {
    if (!readAuthToken()) {
      clearSession();
      return null;
    }

    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      setStatus('authenticated');
      return currentUser;
    } catch {
      clearSession();
      return null;
    }
  }, [clearSession]);

  useEffect(() => {
    let active = true;

    setApiAuthEventHandlers({
      onUnauthorized: () => {
        if (active) clearSession();
      },
      onForbidden: () => {
        toast.error('You do not have permission to perform that action.');
      },
    });

    if (readAuthToken()) {
      void refresh();
    } else {
      clearSession();
    }

    return () => {
      active = false;
      setApiAuthEventHandlers({});
    };
  }, [clearSession, refresh]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const result = await authService.login(credentials);
    writeAuthToken(result.token);
    setUser(result.user);
    setStatus('authenticated');
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // The backend does not revoke tokens server-side, so local logout still applies.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ status, user, login, logout, refresh }),
    [status, user, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
