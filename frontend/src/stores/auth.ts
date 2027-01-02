import { create } from 'zustand';
import {
  fetchMeApi,
  fetchMenusApi,
  loginApi,
  logoutApi,
  type MenuNode,
  type UserProfile,
} from '../api/auth';
import { isMockModeEnabled, setAccessToken, setMockModeEnabled } from '../api/client';

interface AuthState {
  user: UserProfile | null;
  menus: MenuNode[];
  permissions: string[];
  ready: boolean;
  mockMode: boolean;
  bootstrap: () => Promise<void>;
  login: (tenantCode: string, username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  toggleMockMode: (enabled: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  menus: [],
  permissions: [],
  ready: false,
  mockMode: isMockModeEnabled(),

  bootstrap: async () => {
    try {
      const [user, menuRes] = await Promise.all([fetchMeApi(), fetchMenusApi()]);
      set({ user, menus: menuRes.menus, permissions: menuRes.permissions, ready: true });
    } catch {
      set({ user: null, menus: [], permissions: [], ready: true });
    }
  },

  login: async (tenantCode, username, password) => {
    const res = await loginApi({ tenant_code: tenantCode, username, password });
    if (res.credential.auth_mode === 'jwt' && res.credential.access_token) {
      setAccessToken(res.credential.access_token);
    } else {
      setAccessToken(null);
    }
    const menuRes = await fetchMenusApi();
    set({ user: res.user, menus: menuRes.menus, permissions: menuRes.permissions, ready: true });
  },

  logout: async () => {
    try {
      await logoutApi();
    } finally {
      setAccessToken(null);
      set({ user: null, menus: [], permissions: [] });
    }
  },

  toggleMockMode: (enabled) => {
    setMockModeEnabled(enabled);
    setAccessToken(null);
    set({ mockMode: enabled, user: null, menus: [], permissions: [] });
  },
}));
