import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import type { MenuNode } from '../api/auth';
import { useAuthStore } from '../stores/auth';

function MenuTree({ items, depth = 0 }: { items: MenuNode[]; depth?: number }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {items
        .filter((m) => m.visible)
        .map((m) => (
          <li key={m.id}>
            {m.type === 1 ? (
              <div
                style={{
                  padding: `8px 12px 6px ${12 + depth * 14}px`,
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#64748b',
                }}
              >
                {m.name}
              </div>
            ) : (
              <NavLink
                to={m.path || '/'}
                style={({ isActive }) => ({
                  display: 'block',
                  padding: `8px 12px 8px ${12 + depth * 14}px`,
                  borderRadius: 6,
                  textDecoration: 'none',
                  fontSize: 14,
                  color: isActive ? '#0f172a' : '#334155',
                  background: isActive ? '#e2e8f0' : 'transparent',
                  fontWeight: isActive ? 600 : 400,
                })}
              >
                {m.name}
              </NavLink>
            )}
            {m.children && m.children.length > 0 && <MenuTree items={m.children} depth={depth + 1} />}
          </li>
        ))}
    </ul>
  );
}

export function AdminLayout() {
  const { user, menus, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside
        style={{
          width: 220,
          background: '#ffffff',
          borderRight: '1px solid #e2e8f0',
          padding: 12,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 16, padding: '8px 12px 16px' }}>tinyRBAC</div>
        <MenuTree items={menus} />
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <header
          style={{
            height: 52,
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            padding: '0 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: 13, color: '#64748b' }}>Tenant #{user?.tenant_id}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 14 }}>{user?.nickname || user?.username}</span>
            <button
              onClick={handleLogout}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                cursor: 'pointer',
              }}
            >
              退出登录
            </button>
          </div>
        </header>

        <main style={{ flex: 1, padding: 24 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
