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
import { authApi } from '../api/authApi';
import { usersApi } from '@/features/users/api/usersApi';
import type { CurrentUser } from '@/features/users/types/user.types';
import type { LoginRequest, RegisterRequest } from '../types/auth.types';

interface AuthContextValue {
  user: CurrentUser | null;
  isLoading: boolean;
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
  const clearSession = useCallback(() => {
    revision.current++;
    setUser(null);
    setIsLoading(false);
    queryClient.clear();
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    const request = ++revision.current;
    try {
      const me = await usersApi.getMe();
      if (request === revision.current) setUser(me);
    } catch {
      if (request === revision.current) clearSession();
    } finally {
      if (request === revision.current) setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    void refreshUser();
    window.addEventListener('auth:unauthorized', clearSession);
    return () => window.removeEventListener('auth:unauthorized', clearSession);
  }, [refreshUser, clearSession]);

  const login = async (payload: LoginRequest) => {
    await authApi.login(payload);
    await refreshUser();
  };

  const signup = async (payload: RegisterRequest) => {
    await authApi.signup(payload);
    await refreshUser();
  };

  const logout = async () => {
    await authApi.logout();
    clearSession();
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, refreshUser }}>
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
