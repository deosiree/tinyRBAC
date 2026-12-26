import { useQuery } from '@tanstack/react-query';
import { fetchRolesApi } from '../api/rbac';
import { Can } from '../components/Can';

export function RolesPage() {
  const { data: roles = [], isLoading, error } = useQuery({
    queryKey: ['roles'],
    queryFn: fetchRolesApi,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h1 style={{ margin: 0, fontSize: 22 }}>角色管理</h1>

      {error && (
        <div style={{ color: '#dc2626', fontSize: 14 }}>
          {error instanceof Error ? error.message : '加载角色列表失败'}
        </div>
      )}
      {isLoading ? (
        <div style={{ color: '#64748b', fontSize: 14 }}>加载中...</div>
      ) : (
        <div style={{ background: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '10px 14px' }}>ID</th>
                <th style={{ padding: '10px 14px' }}>角色名称</th>
                <th style={{ padding: '10px 14px' }}>编码</th>
                <th style={{ padding: '10px 14px' }}>描述</th>
                <th style={{ padding: '10px 14px' }}>已授权权限码</th>
                <th style={{ padding: '10px 14px' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => {
                const perms = (r.menus || []).map((m) => m.permission).filter(Boolean);
                return (
                  <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 14px' }}>{r.id}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 600 }}>{r.name}</td>
                    <td style={{ padding: '10px 14px' }}><code>{r.code}</code></td>
                    <td style={{ padding: '10px 14px', color: '#64748b' }}>{r.description || '-'}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12, color: '#334155' }}>
                      {perms.length > 0 ? perms.join(', ') : '-'}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <Can code="role:assign">
                        <button
                          type="button"
                          onClick={() => window.alert(`演示按钮：为角色 ${r.name} 分配权限`)}
                          style={{ padding: '4px 10px', borderRadius: 4, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: 12 }}
                        >
                          分配权限
                        </button>
                      </Can>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
