import type { MenuNode, UserProfile } from '../api/auth';

export interface DemoAccount {
  label: string;
  tenantCode: string;
  username: string;
  password: string;
  desc: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: '超级管理员', tenantCode: 'default', username: 'admin', password: 'admin123', desc: '全部菜单与按钮权限' },
  { label: '运营编辑', tenantCode: 'default', username: 'editor', password: 'editor123', desc: '仪表盘 + 用户管理读写' },
  { label: '只读访客', tenantCode: 'default', username: 'viewer', password: 'viewer123', desc: '仅可查看仪表盘' },
  { label: 'Acme 租户', tenantCode: 'acme', username: 'acme_admin', password: 'admin123', desc: '多租户隔离验证' },
];

export const mockAdminUser: UserProfile = {
  id: 1,
  tenant_id: 1,
  username: 'admin',
  nickname: '系统管理员',
  email: 'admin@example.com',
};

export const mockAdminMenus: MenuNode[] = [
  {
    id: 1,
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
    parent_id: 0,
    name: '系统管理',
    path: '/system',
    component: '',
    icon: 'Settings',
    permission: '',
    type: 1,
    sort: 2,
    visible: true,
    children: [
      {
        id: 3,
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
    ],
  },
];

export const mockAdminPermissions = [
  'dashboard:view',
  'user:list',
  'user:create',
  'user:edit',
  'user:delete',
  'role:list',
  'role:assign',
  'menu:list',
];
