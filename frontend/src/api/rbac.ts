import type { MenuNode } from './auth';
import { request } from './client';

export interface RoleSummary {
  id: number;
  name: string;
  code: string;
  description?: string;
  status: number;
}

export interface UserItem {
  id: number;
  tenant_id: number;
  username: string;
  nickname: string;
  email: string;
  status: number;
  roles?: RoleSummary[];
}

export interface RoleItem extends RoleSummary {
  tenant_id: number;
  menus?: MenuNode[];
}

export interface CreateUserPayload {
  username: string;
  password: string;
  nickname: string;
  email: string;
  status: number;
  role_ids: number[];
}

export interface UpdateUserPayload {
  nickname: string;
  email: string;
  password?: string;
  status: number;
  role_ids: number[];
}

export function fetchUsersApi() {
  return request<UserItem[]>('/api/users');
}

export function createUserApi(body: CreateUserPayload) {
  return request<UserItem>('/api/users', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateUserApi(id: number, body: UpdateUserPayload) {
  return request<UserItem>(`/api/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function deleteUserApi(id: number) {
  return request<null>(`/api/users/${id}`, {
    method: 'DELETE',
  });
}

export function fetchRolesApi() {
  return request<RoleItem[]>('/api/roles');
}

export function fetchMenuTreeApi() {
  return request<MenuNode[]>('/api/menus/tree');
}
