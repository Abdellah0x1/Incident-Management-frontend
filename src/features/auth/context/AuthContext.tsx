import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { nextSession } from '@/shared/api/http';
import { authApi } from '../api/authApi';
import { usersApi } from '@/features/users/api/usersApi';
import type { CurrentUser } from '@/features/users/types/user.types';
import type { LoginRequest, RegisterRequest } from '../types/auth.types';

interface AuthContextValue {
  user: CurrentUser | null;
  isLoading: boolean;
  accessKey: string;
  resetAccess: () => void;
  login: (payload: LoginRequest) => Promise<void>;
  signup: (payload: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const queryClient = useQueryClient();
  const revision = useRef(0);
  const current = useRef<CurrentUser | null>(null);
  const [epoch, setEpoch] = useState(0);
  const accessKey = [user?.id, epoch].join(':');

  const resetAccess = useCallback(() => {
    queryClient.removeQueries({
      predicate: ({ queryKey }) => ['incidents', 'audit', 'notifications', 'emergency'].includes(String(queryKey[0])),
    });
    queryClient.getMutationCache().clear();
    setEpoch((value) => value + 1);
  }, [queryClient]);

  const replaceSession = useCallback((next: CurrentUser | null) => {
    nextSession();
    queryClient.clear();
    setEpoch((value) => value + 1);
    current.current = next;
    setUser(next);
  }, [queryClient]);

  const clearSession = useCallback(() => {
    revision.current++;
    replaceSession(null);
    setIsLoading(false);
  }, [replaceSession]);

  const refreshUser = useCallback(async () => {
    const request = ++revision.current;
    try {
      const me = await usersApi.getMe();
      if (request !== revision.current) return;
      const previous = current.current;
      if (previous?.id !== me.id) {
        replaceSession(me);
      } else {
        if (previous.platformRole !== me.platformRole ||
            JSON.stringify(previous.memberships) !== JSON.stringify(me.memberships)) resetAccess();
        current.current = me;
        setUser(me);
      }
    } catch {
      if (request === revision.current) clearSession();
    } finally {
      if (request === revision.current) setIsLoading(false);
    }
  }, [clearSession, replaceSession, resetAccess]);

  useEffect(() => {
    void refreshUser();
    const onFocus = () => { if (current.current) void refreshUser(); };
    const onDenied = () => {
      if (!current.current) return;
      resetAccess();
      void refreshUser();
      toast.error('Access changed. Your incident permissions are being refreshed.');
    };
    window.addEventListener('auth:unauthorized', clearSession);
    window.addEventListener('auth:access-denied', onDenied);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('auth:unauthorized', clearSession);
      window.removeEventListener('auth:access-denied', onDenied);
      window.removeEventListener('focus', onFocus);
    };
  }, [refreshUser, clearSession, resetAccess]);

  const login = async (payload: LoginRequest) => {
    await authApi.login(payload);
    await refreshUser();
  };

  const signup = async (payload: RegisterRequest) => {
    await authApi.signup(payload);
    await refreshUser();
  };

  const logout = async () => {
    clearSession();
    try {
      await authApi.logout();
    } catch {
      toast.error('Local data cleared. Sign-out failed on the server. Close this browser before sharing it.');
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, accessKey, resetAccess, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
