import { beforeEach, describe, expect, it } from 'vitest';
import type { LoginResult, MenuNode, UserProfile } from '../api/auth';
import type { RoleItem, UserItem } from '../api/rbac';
import { handleMockRequest, mockDb, MockHttpError } from './mockServer';

async function loginAs(tenantCode: string, username: string, password: string): Promise<Headers> {
  const res = await handleMockRequest<LoginResult>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ tenant_code: tenantCode, username, password }),
    },
    new Headers({ 'Content-Type': 'application/json' }),
  );
  return new Headers({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${res.credential.access_token}`,
  });
}

describe('RBAC mockServer', () => {
  beforeEach(() => {
    mockDb.reset();
  });

  it('authenticates seeded accounts and rejects invalid credentials', async () => {
    const headers = await loginAs('default', 'admin', 'admin123');
    const me = await handleMockRequest<UserProfile>('/api/me', { method: 'GET' }, headers);
    expect(me.username).toBe('admin');
    expect(me.tenant_id).toBe(1);

    await expect(loginAs('default', 'admin', 'wrongpass')).rejects.toMatchObject({
      status: 401,
    });
  });

  it('returns role-scoped dynamic menus and permissions', async () => {
    const adminHeaders = await loginAs('default', 'admin', 'admin123');
    const adminMenus = await handleMockRequest<{ menus: MenuNode[]; permissions: string[] }>(
      '/api/menus',
      { method: 'GET' },
      adminHeaders,
    );
    expect(adminMenus.permissions).toContain('user:delete');
    expect(adminMenus.permissions).toContain('role:list');
    expect(adminMenus.permissions).toContain('menu:list');
    expect(adminMenus.menus).toHaveLength(2);

    const viewerHeaders = await loginAs('default', 'viewer', 'viewer123');
    const viewerMenus = await handleMockRequest<{ menus: MenuNode[]; permissions: string[] }>(
      '/api/menus',
      { method: 'GET' },
      viewerHeaders,
    );
    expect(viewerMenus.permissions).toEqual(['dashboard:view']);
    expect(viewerMenus.menus).toHaveLength(1);
  });

  it('enforces RBAC permission guards for editor and viewer', async () => {
    const viewerHeaders = await loginAs('default', 'viewer', 'viewer123');
    await expect(
      handleMockRequest('/api/users', { method: 'GET' }, viewerHeaders),
    ).rejects.toBeInstanceOf(MockHttpError);
    await expect(
      handleMockRequest('/api/users', { method: 'GET' }, viewerHeaders),
    ).rejects.toMatchObject({ status: 403 });

    const editorHeaders = await loginAs('default', 'editor', 'editor123');
    const users = await handleMockRequest<UserItem[]>('/api/users', { method: 'GET' }, editorHeaders);
    expect(users.length).toBe(3);

    await expect(
      handleMockRequest('/api/users/3', { method: 'DELETE' }, editorHeaders),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      handleMockRequest('/api/roles', { method: 'GET' }, editorHeaders),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('supports user CRUD, prevents self-deletion, and enforces tenant isolation', async () => {
    const adminHeaders = await loginAs('default', 'admin', 'admin123');

    // Create user
    const created = await handleMockRequest<UserItem>(
      '/api/users',
      {
        method: 'POST',
        body: JSON.stringify({
          username: 'qa_user',
          password: 'password123',
          nickname: 'QA 测试员',
          email: 'qa@example.com',
          status: 1,
          role_ids: [2],
        }),
      },
      adminHeaders,
    );
    expect(created.username).toBe('qa_user');
    expect(created.roles?.map((r) => r.code)).toEqual(['editor']);

    // Duplicate username -> 409
    await expect(
      handleMockRequest(
        '/api/users',
        {
          method: 'POST',
          body: JSON.stringify({
            username: 'qa_user',
            password: 'password123',
            nickname: 'Dup',
            email: '',
            status: 1,
            role_ids: [],
          }),
        },
        adminHeaders,
      ),
    ).rejects.toMatchObject({ status: 409 });

    // Update user
    const updated = await handleMockRequest<UserItem>(
      `/api/users/${created.id}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          nickname: '高级 QA',
          email: 'senior-qa@example.com',
          status: 1,
          role_ids: [3],
        }),
      },
      adminHeaders,
    );
    expect(updated.nickname).toBe('高级 QA');
    expect(updated.roles?.map((r) => r.code)).toEqual(['viewer']);

    // Cannot delete self -> 400
    await expect(
      handleMockRequest('/api/users/1', { method: 'DELETE' }, adminHeaders),
    ).rejects.toMatchObject({ status: 400 });

    // Delete created user
    await handleMockRequest(`/api/users/${created.id}`, { method: 'DELETE' }, adminHeaders);
    const remaining = await handleMockRequest<UserItem[]>('/api/users', { method: 'GET' }, adminHeaders);
    expect(remaining.some((u) => u.id === created.id)).toBe(false);

    // Roles & menu tree for default admin
    const roles = await handleMockRequest<RoleItem[]>('/api/roles', { method: 'GET' }, adminHeaders);
    expect(roles.map((r) => r.code)).toEqual(['admin', 'editor', 'viewer']);

    const tree = await handleMockRequest<MenuNode[]>('/api/menus/tree', { method: 'GET' }, adminHeaders);
    expect(tree).toHaveLength(2);

    // Tenant isolation: acme_admin only sees acme menus
    const acmeHeaders = await loginAs('acme', 'acme_admin', 'admin123');
    const acmeMenus = await handleMockRequest<{ menus: MenuNode[]; permissions: string[] }>(
      '/api/menus',
      { method: 'GET' },
      acmeHeaders,
    );
    expect(acmeMenus.menus[0]?.name).toBe('Acme 仪表盘');
    expect(acmeMenus.permissions).toEqual(['dashboard:view']);
  });
});
