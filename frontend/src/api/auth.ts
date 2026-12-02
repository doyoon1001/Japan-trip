/**
 * Auth API client — wraps POST /auth/register, POST /auth/login, GET /auth/me
 */

const BASE_URL = import.meta.env.VITE_API_URL ?? '';

export interface UserOut {
  id: number;
  email: string;
  nickname: string;
  profile_image: string | null;
  created_at: string;
}

export interface TokenOut {
  access_token: string;
  token_type: string;
  user: UserOut;
}

export interface RegisterPayload {
  email: string;
  password: string;
  nickname: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (typeof body.detail === 'string') {
        detail = body.detail;
      } else if (Array.isArray(body.detail)) {
        // FastAPI 422: [{ loc, msg }, ...]
        detail = body.detail.map((d: { msg: string }) => d.msg).join(', ');
      }
    } catch {
      // keep the status code message
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function register(payload: RegisterPayload): Promise<TokenOut> {
  const res = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse<TokenOut>(res);
}

export async function login(payload: LoginPayload): Promise<TokenOut> {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse<TokenOut>(res);
}

export async function fetchMe(token: string): Promise<UserOut> {
  const res = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleResponse<UserOut>(res);
}

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  const res = await fetch(`${BASE_URL}/auth/password/forgot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return handleResponse<{ message: string }>(res);
}

export async function resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
  const res = await fetch(`${BASE_URL}/auth/password/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, new_password: newPassword }),
  });
  return handleResponse<{ message: string }>(res);
}
