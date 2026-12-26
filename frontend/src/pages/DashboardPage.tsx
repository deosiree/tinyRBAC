import { Can } from '../components/Can';
import { useAuthStore } from '../stores/auth';

export function DashboardPage() {
  const { user, permissions } = useAuthStore();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h1 style={{ margin: 0, fontSize: 22 }}>仪表盘</h1>
      <div style={{ background: '#ffffff', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div>当前用户：{user?.nickname || user?.username}</div>
        <div style={{ marginTop: 6, fontSize: 13, color: '#64748b' }}>
          已加载权限码：{permissions.join(', ') || '无'}
        </div>
      </div>

      <Can code="user:list">
        <div style={{ background: '#ffffff', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0' }}>
          此区块受 <code>&lt;Can code=&quot;user:list&quot;&gt;</code> 保护，仅具备对应权限的角色可见。
        </div>
      </Can>
    </div>
  );
}
