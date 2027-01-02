import { handleMockRequest, MockHttpError } from '../mocks/mockServer';

const TOKEN_KEY = 'tinyrbac_access_token';
const MOCK_MODE_KEY = 'tinyrbac_mock_mode';

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function isMockModeEnabled(): boolean {
  const stored = localStorage.getItem(MOCK_MODE_KEY);
  if (stored === 'true') return true;
  if (stored === 'false') return false;
  return import.meta.env.VITE_ENABLE_MOCK === 'true';
}

export function setMockModeEnabled(enabled: boolean) {
  localStorage.setItem(MOCK_MODE_KEY, enabled ? 'true' : 'false');
}

export async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  // JWT 模式下自动附带 Bearer Token；Cookie-Session 模式下依赖下方 credentials: 'include'
  const token = getAccessToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (isMockModeEnabled()) {
    try {
      return await handleMockRequest<T>(url, init, headers);
    } catch (err) {
      if (err instanceof MockHttpError) {
        if (err.status === 401) {
          setAccessToken(null);
        }
        throw new ApiError(err.status, err.message);
      }
      throw err;
    }
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  });

  const payload = (await res.json()) as ApiResponse<T>;
  if (!res.ok || payload.code !== 0) {
    if (res.status === 401) {
      setAccessToken(null);
    }
    throw new ApiError(res.status, payload.message || `HTTP ${res.status}`);
  }
  return payload.data;
}
