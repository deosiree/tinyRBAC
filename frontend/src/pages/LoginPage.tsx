import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEMO_ACCOUNTS } from '../mocks/fixtures';
import { useAuthStore } from '../stores/auth';

export function LoginPage() {
  const { login, mockMode, toggleMockMode } = useAuthStore();
  const navigate = useNavigate();

  const [tenantCode, setTenantCode] = useState('default');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(tenantCode.trim(), username.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const fillAccount = (t: string, u: string, p: string) => {
    setTenantCode(t);
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <form
        onSubmit={handleSubmit}
        style={{
          width: 380,
          background: '#ffffff',
          padding: 24,
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 20 }}>登录 tinyRBAC</h2>

        {/* 运行模式切换：真实后端 vs 零依赖 Mock 引擎 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '8px 10px',
            borderRadius: 8,
            background: mockMode ? '#fffbeb' : '#f8fafc',
            border: `1px solid ${mockMode ? '#fde68a' : '#e2e8f0'}`,
            fontSize: 12,
          }}
        >
          <span>
            数据源：<strong>{mockMode ? '本地 Mock 引擎（免后端）' : 'Go 后端 API'}</strong>
          </span>
          <button
            type="button"
            onClick={() => toggleMockMode(!mockMode)}
            style={{
              padding: '3px 8px',
              fontSize: 11,
              borderRadius: 4,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            切换为{mockMode ? '后端 API' : '本地 Mock'}
          </button>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
          租户编码
          <input
            value={tenantCode}
            onChange={(e) => setTenantCode(e.target.value)}
            required
            style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
          用户名
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
          密码
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
          />
        </label>

        {error && <div style={{ color: '#dc2626', fontSize: 13 }}>{error}</div>}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '10px 12px',
            borderRadius: 6,
            border: 'none',
            background: '#0f172a',
            color: '#ffffff',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? '登录中...' : '登录'}
        </button>

        {(import.meta.env.DEV || mockMode) && (
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>种子测试账号一键填充：</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={`${acc.tenantCode}-${acc.username}`}
                  type="button"
                  title={acc.desc}
                  onClick={() => fillAccount(acc.tenantCode, acc.username, acc.password)}
                  style={{
                    padding: '6px 8px',
                    fontSize: 12,
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontWeight: 600, color: '#0f172a' }}>{acc.label}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{acc.tenantCode}/{acc.username}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
