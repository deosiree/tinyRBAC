import type { MenuNode, UserProfile } from '../api/auth';
import type {
  CreateUserPayload,
  RoleItem,
  RoleSummary,
  UpdateUserPayload,
  UserItem,
} from '../api/rbac';

interface MockTenantRecord {
  id: number;
  name: string;
  code: string;
  status: number;
}

interface MockRoleRecord extends RoleSummary {
  tenant_id: number;
  menu_ids: number[];
}

interface MockMenuRecord {
  id: number;
  tenant_id: number;
  parent_id: number;
  name: string;
  path: string;
  component: string;
  icon: string;
  permission: string;
  type: number; // 1=目录, 2=菜单, 3=按钮
  sort: number;
  visible: boolean;
}

interface MockUserRecord extends UserProfile {
  password: string;
  status: number;
  role_ids: number[];
}

const SEED_TENANTS: MockTenantRecord[] = [
  { id: 1, name: '默认租户', code: 'default', status: 1 },
  { id: 2, name: 'Acme 示例租户', code: 'acme', status: 1 },
];

const SEED_MENUS: MockMenuRecord[] = [
  // Tenant 1: default (与 backend/internal/service/seed.go 1:1 对齐)
  {
    id: 1,
    tenant_id: 1,
    parent_id: 0,
    name: '仪表盘',
    path: '/dashboard',
    component: 'dashboard/index',
    icon: 'LayoutDashboard',
    permission: 'dashboard:view',
    type: 2,
    sort: 1,
    visible: true,
  },
  {
    id: 2,
    tenant_id: 1,
    parent_id: 0,
    name: '系统管理',
    path: '/system',
    component: '',
    icon: 'Settings',
    permission: '',
    type: 1,
    sort: 2,
    visible: true,
  },
  {
    id: 3,
    tenant_id: 1,
    parent_id: 2,
    name: '用户管理',
    path: '/system/users',
    component: 'system/users/index',
    icon: 'Users',
    permission: 'user:list',
    type: 2,
    sort: 1,
    visible: true,
  },
  {
    id: 4,
    tenant_id: 1,
    parent_id: 2,
    name: '角色管理',
    path: '/system/roles',
    component: 'system/roles/index',
    icon: 'Shield',
    permission: 'role:list',
    type: 2,
    sort: 2,
    visible: true,
  },
  {
    id: 5,
    tenant_id: 1,
    parent_id: 2,
    name: '菜单管理',
    path: '/system/menus',
    component: 'system/menus/index',
    icon: 'Menu',
    permission: 'menu:list',
    type: 2,
    sort: 3,
    visible: true,
  },
  {
    id: 6,
    tenant_id: 1,
    parent_id: 3,
    name: '新增用户',
    path: '',
    component: '',
    icon: '',
    permission: 'user:create',
    type: 3,
    sort: 1,
    visible: false,
  },
  {
    id: 7,
    tenant_id: 1,
    parent_id: 3,
    name: '编辑用户',
    path: '',
    component: '',
    icon: '',
    permission: 'user:edit',
    type: 3,
    sort: 2,
    visible: false,
  },
  {
    id: 8,
    tenant_id: 1,
    parent_id: 3,
    name: '删除用户',
    path: '',
    component: '',
    icon: '',
    permission: 'user:delete',
    type: 3,
    sort: 3,
    visible: false,
  },
  {
    id: 9,
    tenant_id: 1,
    parent_id: 4,
    name: '分配权限',
    path: '',
    component: '',
    icon: '',
    permission: 'role:assign',
    type: 3,
    sort: 1,
    visible: false,
  },
  // Tenant 2: acme
  {
    id: 10,
    tenant_id: 2,
    parent_id: 0,
    name: 'Acme 仪表盘',
    path: '/dashboard',
    component: 'dashboard/index',
    icon: 'LayoutDashboard',
    permission: 'dashboard:view',
    type: 2,
    sort: 1,
    visible: true,
  },
];

const SEED_ROLES: MockRoleRecord[] = [
  {
    id: 1,
    tenant_id: 1,
    name: '超级管理员',
    code: 'admin',
    description: '全部菜单与按钮权限',
    status: 1,
    menu_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  },
  {
    id: 2,
    tenant_id: 1,
    name: '运营编辑',
    code: 'editor',
    description: '仪表盘与用户管理读写权限',
    status: 1,
    menu_ids: [1, 2, 3, 6, 7],
  },
  {
    id: 3,
    tenant_id: 1,
    name: '只读访客',
    code: 'viewer',
    description: '仅可查看仪表盘',
    status: 1,
    menu_ids: [1],
  },
  {
    id: 4,
    tenant_id: 2,
    name: '租户管理员',
    code: 'admin',
    description: 'Acme 租户管理员',
    status: 1,
    menu_ids: [10],
  },
];

const SEED_USERS: MockUserRecord[] = [
  {
    id: 1,
    tenant_id: 1,
    username: 'admin',
    password: 'admin123',
    nickname: '系统管理员',
    email: 'admin@example.com',
    status: 1,
    role_ids: [1],
  },
  {
    id: 2,
    tenant_id: 1,
    username: 'editor',
    password: 'editor123',
    nickname: '运营编辑',
    email: 'editor@example.com',
    status: 1,
    role_ids: [2],
  },
  {
    id: 3,
    tenant_id: 1,
    username: 'viewer',
    password: 'viewer123',
    nickname: '只读访客',
    email: 'viewer@example.com',
    status: 1,
    role_ids: [3],
  },
  {
    id: 4,
    tenant_id: 2,
    username: 'acme_admin',
    password: 'admin123',
    nickname: 'Acme 管理员',
    email: 'admin@acme.test',
    status: 1,
    role_ids: [4],
  },
];

class MockDatabase {
  tenants: MockTenantRecord[] = [];
  roles: MockRoleRecord[] = [];
  menus: MockMenuRecord[] = [];
  users: MockUserRecord[] = [];
  nextUserId = 100;

  constructor() {
    this.reset();
  }

  reset() {
    this.tenants = structuredClone(SEED_TENANTS);
    this.roles = structuredClone(SEED_ROLES);
    this.menus = structuredClone(SEED_MENUS);
    this.users = structuredClone(SEED_USERS);
    this.nextUserId = 100;
  }
}

export const mockDb = new MockDatabase();

export class MockHttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function toMenuNode(m: MockMenuRecord): MenuNode {
  return {
    id: m.id,
    parent_id: m.parent_id,
    name: m.name,
    path: m.path,
    component: m.component,
    icon: m.icon,
    permission: m.permission,
    type: m.type,
    sort: m.sort,
    visible: m.visible,
  };
}

function buildMenuTree(menus: MockMenuRecord[]): MenuNode[] {
  const sorted = [...menus].sort((a, b) => (a.sort !== b.sort ? a.sort - b.sort : a.id - b.id));
  const nodeMap = new Map<number, MenuNode>();
  for (const m of sorted) {
    nodeMap.set(m.id, toMenuNode(m));
  }

  const roots: MenuNode[] = [];
  for (const m of sorted) {
    const node = nodeMap.get(m.id)!;
    if (m.parent_id === 0) {
      roots.push(node);
      continue;
    }
    const parent = nodeMap.get(m.parent_id);
    if (parent) {
      if (!parent.children) parent.children = [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

function getEnabledUserRoles(user: MockUserRecord): MockRoleRecord[] {
  return mockDb.roles.filter(
    (r) => r.tenant_id === user.tenant_id && r.status === 1 && user.role_ids.includes(r.id),
  );
}

function getUserMenusAndPerms(user: MockUserRecord): { menus: MenuNode[]; permissions: string[] } {
  const roles = getEnabledUserRoles(user);
  if (roles.length === 0) {
    return { menus: [], permissions: [] };
  }

  const allowedMenuIds = new Set<number>();
  for (const r of roles) {
    for (const mid of r.menu_ids) {
      allowedMenuIds.add(mid);
    }
  }

  const matchedMenus = mockDb.menus.filter(
    (m) => m.tenant_id === user.tenant_id && allowedMenuIds.has(m.id),
  );

  const permSet = new Set<string>();
  const navMenus: MockMenuRecord[] = [];
  for (const m of matchedMenus) {
    if (m.permission) {
      permSet.add(m.permission);
    }
    if (m.type !== 3) {
      navMenus.push(m);
    }
  }

  return {
    menus: buildMenuTree(navMenus),
    permissions: Array.from(permSet).sort(),
  };
}

function toUserProfile(u: MockUserRecord): UserProfile {
  return {
    id: u.id,
    tenant_id: u.tenant_id,
    username: u.username,
    nickname: u.nickname,
    email: u.email,
  };
}

function toRoleSummary(r: MockRoleRecord): RoleSummary {
  return {
    id: r.id,
    name: r.name,
    code: r.code,
    description: r.description,
    status: r.status,
  };
}

function toUserItem(u: MockUserRecord): UserItem {
  return {
    ...toUserProfile(u),
    status: u.status,
    roles: getEnabledUserRoles(u).map(toRoleSummary),
  };
}

function getAuthenticatedUser(headers: Headers): MockUserRecord {
  const auth = headers.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+mock_token_(\d+)$/);
  if (!match) {
    throw new MockHttpError(401, 'unauthenticated');
  }
  const uid = Number(match[1]);
  const user = mockDb.users.find((u) => u.id === uid && u.status === 1);
  if (!user) {
    throw new MockHttpError(401, 'unauthenticated');
  }
  const tenant = mockDb.tenants.find((t) => t.id === user.tenant_id && t.status === 1);
  if (!tenant) {
    throw new MockHttpError(401, 'unauthenticated');
  }
  return user;
}

function requirePermission(user: MockUserRecord, code: string) {
  const { permissions } = getUserMenusAndPerms(user);
  if (!permissions.includes(code)) {
    throw new MockHttpError(403, `permission denied: missing ${code}`);
  }
}

function filterValidTenantRoleIds(tenantId: number, roleIds: number[] = []): number[] {
  const validSet = new Set(
    mockDb.roles.filter((r) => r.tenant_id === tenantId).map((r) => r.id),
  );
  return Array.from(new Set(roleIds.filter((id) => validSet.has(id))));
}

/**
 * 内存级 Mock API 路由器：当开启 VITE_ENABLE_MOCK 或前端切换为本地 Mock 模式时，
 * 直接拦截 /api/* 请求并运行与 Go 后端一致的多租户 RBAC 权限校验与用户/角色/菜单接口。
 */
export async function handleMockRequest<T>(
  url: string,
  init: RequestInit,
  headers: Headers,
): Promise<T> {
  const method = (init.method || 'GET').toUpperCase();
  const parsedUrl = new URL(url, 'http://mock.local');
  const path = parsedUrl.pathname;
  const body = init.body ? JSON.parse(String(init.body)) : undefined;

  // POST /api/auth/login
  if (method === 'POST' && path === '/api/auth/login') {
    const { tenant_code, username, password } = body as {
      tenant_code: string;
      username: string;
      password: string;
    };
    const tenant = mockDb.tenants.find((t) => t.code === tenant_code);
    if (!tenant) {
      throw new MockHttpError(401, 'invalid tenant, username, or password');
    }
    if (tenant.status !== 1) {
      throw new MockHttpError(403, 'tenant or user is disabled');
    }
    const found = mockDb.users.find(
      (u) => u.tenant_id === tenant.id && u.username === username && u.password === password,
    );
    if (!found) {
      throw new MockHttpError(401, 'invalid tenant, username, or password');
    }
    if (found.status !== 1) {
      throw new MockHttpError(403, 'tenant or user is disabled');
    }
    return {
      credential: {
        auth_mode: 'jwt',
        access_token: `mock_token_${found.id}`,
        expires_in: 7200,
      },
      user: toUserProfile(found),
    } as T;
  }

  // POST /api/auth/logout
  if (method === 'POST' && path === '/api/auth/logout') {
    return null as T;
  }

  const user = getAuthenticatedUser(headers);

  // GET /api/me
  if (method === 'GET' && path === '/api/me') {
    return toUserProfile(user) as T;
  }

  // GET /api/menus
  if (method === 'GET' && path === '/api/menus') {
    return getUserMenusAndPerms(user) as T;
  }

  // GET /api/users
  if (method === 'GET' && path === '/api/users') {
    requirePermission(user, 'user:list');
    return mockDb.users
      .filter((u) => u.tenant_id === user.tenant_id)
      .sort((a, b) => a.id - b.id)
      .map(toUserItem) as T;
  }

  // POST /api/users
  if (method === 'POST' && path === '/api/users') {
    requirePermission(user, 'user:create');
    const payload = body as CreateUserPayload;
    const username = (payload.username || '').trim();
    if (username.length < 2) {
      throw new MockHttpError(400, 'username must be at least 2 characters');
    }
    if (!payload.password || payload.password.length < 6) {
      throw new MockHttpError(400, 'password must be at least 6 characters');
    }
    if (mockDb.users.some((u) => u.tenant_id === user.tenant_id && u.username === username)) {
      throw new MockHttpError(409, 'username already exists');
    }
    const created: MockUserRecord = {
      id: mockDb.nextUserId++,
      tenant_id: user.tenant_id,
      username,
      password: payload.password,
      nickname: (payload.nickname || '').trim(),
      email: (payload.email || '').trim(),
      status: payload.status === 2 ? 2 : 1,
      role_ids: filterValidTenantRoleIds(user.tenant_id, payload.role_ids),
    };
    mockDb.users.push(created);
    return toUserItem(created) as T;
  }

  // PUT / DELETE /api/users/:id
  const userMatch = path.match(/^\/api\/users\/(\d+)$/);
  if (userMatch) {
    const targetId = Number(userMatch[1]);
    const target = mockDb.users.find(
      (u) => u.id === targetId && u.tenant_id === user.tenant_id,
    );

    if (method === 'PUT') {
      requirePermission(user, 'user:edit');
      if (!target) {
        throw new MockHttpError(404, 'user not found');
      }
      const payload = body as UpdateUserPayload;
      target.nickname = (payload.nickname || '').trim();
      target.email = (payload.email || '').trim();
      target.status = payload.status === 2 ? 2 : 1;
      if (payload.password && payload.password.trim() !== '') {
        target.password = payload.password;
      }
      target.role_ids = filterValidTenantRoleIds(user.tenant_id, payload.role_ids);
      return toUserItem(target) as T;
    }

    if (method === 'DELETE') {
      requirePermission(user, 'user:delete');
      if (targetId === user.id) {
        throw new MockHttpError(400, 'cannot delete current login user');
      }
      if (!target) {
        throw new MockHttpError(404, 'user not found');
      }
      mockDb.users = mockDb.users.filter((u) => u.id !== targetId);
      return null as T;
    }
  }

  // GET /api/roles
  if (method === 'GET' && path === '/api/roles') {
    requirePermission(user, 'role:list');
    const roles: RoleItem[] = mockDb.roles
      .filter((r) => r.tenant_id === user.tenant_id)
      .sort((a, b) => a.id - b.id)
      .map((r) => ({
        ...toRoleSummary(r),
        tenant_id: r.tenant_id,
        menus: mockDb.menus
          .filter((m) => m.tenant_id === user.tenant_id && r.menu_ids.includes(m.id))
          .map(toMenuNode),
      }));
    return roles as T;
  }

  // GET /api/menus/tree
  if (method === 'GET' && path === '/api/menus/tree') {
    requirePermission(user, 'menu:list');
    const tenantMenus = mockDb.menus.filter((m) => m.tenant_id === user.tenant_id);
    return buildMenuTree(tenantMenus) as T;
  }

  throw new MockHttpError(404, `mock route not found: ${method} ${path}`);
}
