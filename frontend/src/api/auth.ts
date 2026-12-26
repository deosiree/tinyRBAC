import { request } from './client';

export interface UserProfile {
  id: number;
  tenant_id: number;
  username: string;
  nickname: string;
  email: string;
}

export interface MenuNode {
  id: number;
  parent_id: number;
  name: string;
  path: string;
  component: string;
  icon: string;
  permission: string;
  type: number;
  sort: number;
  visible: boolean;
  children?: MenuNode[];
}

export interface LoginResult {
  credential: {
    auth_mode: 'jwt' | 'session';
    access_token?: string;
    expires_in: number;
  };
  user: UserProfile;
}

export function loginApi(body: { tenant_code: string; username: string; password: string }) {
  return request<LoginResult>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function logoutApi() {
  return request<null>('/api/auth/logout', { method: 'POST' });
}

export function fetchMeApi() {
  return request<UserProfile>('/api/me');
}

export function fetchMenusApi() {
  return request<{ menus: MenuNode[]; permissions: string[] }>('/api/menus');
}
