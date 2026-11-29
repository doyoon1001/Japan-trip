import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchMe,
  login as apiLogin,
  register as apiRegister,
  type LoginPayload,
  type RegisterPayload,
  type UserOut,
} from '../api/auth';

const TOKEN_KEY = 'japan_trip_token';

interface AuthState {
  user: UserOut | null;
  token: string | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: localStorage.getItem(TOKEN_KEY),
    loading: true,
  });

  // On mount, verify the stored token is still valid.
  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (!stored) {
      setState((s) => ({ ...s, loading: false }));
      return;
    }
    fetchMe(stored)
      .then((user) =>
        setState({ user, token: stored, loading: false })
      )
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setState({ user: null, token: null, loading: false });
      });
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const { access_token, user } = await apiLogin(payload);
    localStorage.setItem(TOKEN_KEY, access_token);
    setState({ user, token: access_token, loading: false });
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const { access_token, user } = await apiRegister(payload);
    localStorage.setItem(TOKEN_KEY, access_token);
    setState({ user, token: access_token, loading: false });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setState({ user: null, token: null, loading: false });
  }, []);

  const value = useMemo(
    () => ({ ...state, login, register, logout }),
    [state, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
