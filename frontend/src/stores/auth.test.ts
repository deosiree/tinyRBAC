import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth';
import * as client from '../api/client';
import { mockAdminMenus, mockAdminPermissions, mockAdminUser } from '../mocks/fixtures';
import { useAuthStore } from './auth';

vi.mock('../api/auth', () => ({
  loginApi: vi.fn(),
  logoutApi: vi.fn(),
  fetchMeApi: vi.fn(),
  fetchMenusApi: vi.fn(),
}));

vi.mock('../api/client', () => ({
  setAccessToken: vi.fn(),
  isMockModeEnabled: vi.fn(() => false),
  setMockModeEnabled: vi.fn(),
}));

describe('useAuthStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ user: null, menus: [], permissions: [], ready: false, mockMode: false });
  });

  it('stores user, menus, permissions and token on jwt login', async () => {
    vi.mocked(authApi.loginApi).mockResolvedValue({
      credential: { auth_mode: 'jwt', access_token: 'tok_123', expires_in: 7200 },
      user: mockAdminUser,
    });
    vi.mocked(authApi.fetchMenusApi).mockResolvedValue({
      menus: mockAdminMenus,
      permissions: mockAdminPermissions,
    });

    await useAuthStore.getState().login('default', 'admin', 'admin123');

    expect(client.setAccessToken).toHaveBeenCalledWith('tok_123');
    const state = useAuthStore.getState();
    expect(state.user?.username).toBe('admin');
    expect(state.menus).toHaveLength(2);
    expect(state.permissions).toContain('user:create');
    expect(state.ready).toBe(true);
  });

  it('clears state and token on logout', async () => {
    useAuthStore.setState({
      user: mockAdminUser,
      menus: mockAdminMenus,
      permissions: mockAdminPermissions,
      ready: true,
    });
    vi.mocked(authApi.logoutApi).mockResolvedValue(null);

    await useAuthStore.getState().logout();

    expect(client.setAccessToken).toHaveBeenCalledWith(null);
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.menus).toEqual([]);
    expect(state.permissions).toEqual([]);
  });

  it('toggles mock mode and resets auth session', () => {
    useAuthStore.setState({
      user: mockAdminUser,
      menus: mockAdminMenus,
      permissions: mockAdminPermissions,
      mockMode: false,
    });

    useAuthStore.getState().toggleMockMode(true);

    expect(client.setMockModeEnabled).toHaveBeenCalledWith(true);
    expect(client.setAccessToken).toHaveBeenCalledWith(null);
    const state = useAuthStore.getState();
    expect(state.mockMode).toBe(true);
    expect(state.user).toBeNull();
    expect(state.menus).toEqual([]);
    expect(state.permissions).toEqual([]);
  });
});
