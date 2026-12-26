const TOKEN_KEY = 'tinyrbac_access_token';

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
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
    throw new Error(payload.message || `HTTP ${res.status}`);
  }
  return payload.data;
}
