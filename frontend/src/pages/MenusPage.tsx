import { useQuery } from '@tanstack/react-query';
import type { MenuNode } from '../api/auth';
import { fetchMenuTreeApi } from '../api/rbac';

const TYPE_LABEL: Record<number, string> = {
  1: '目录',
  2: '菜单',
  3: '按钮',
};

function flattenTree(nodes: MenuNode[], depth = 0): Array<{ node: MenuNode; depth: number }> {
  const result: Array<{ node: MenuNode; depth: number }> = [];
  for (const node of nodes) {
    result.push({ node, depth });
    if (node.children && node.children.length > 0) {
      result.push(...flattenTree(node.children, depth + 1));
    }
  }
  return result;
}

export function MenusPage() {
  const { data: tree = [], isLoading, error } = useQuery({
    queryKey: ['menus', 'tree'],
    queryFn: fetchMenuTreeApi,
  });

  const rows = flattenTree(tree);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h1 style={{ margin: 0, fontSize: 22 }}>菜单管理</h1>

      {error && (
        <div style={{ color: '#dc2626', fontSize: 14 }}>
          {error instanceof Error ? error.message : '加载菜单树失败'}
        </div>
      )}
      {isLoading ? (
        <div style={{ color: '#64748b', fontSize: 14 }}>加载中...</div>
      ) : (
        <div style={{ background: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '10px 14px' }}>名称</th>
                <th style={{ padding: '10px 14px' }}>类型</th>
                <th style={{ padding: '10px 14px' }}>路由路径</th>
                <th style={{ padding: '10px 14px' }}>权限码</th>
                <th style={{ padding: '10px 14px' }}>排序</th>
                <th style={{ padding: '10px 14px' }}>侧边栏可见</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ node, depth }) => (
                <tr key={node.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: `10px 14px 10px ${14 + depth * 22}px`, fontWeight: depth === 0 ? 600 : 400 }}>
                    {depth > 0 ? '└ ' : ''}{node.name}
                  </td>
                  <td style={{ padding: '10px 14px' }}>{TYPE_LABEL[node.type] || node.type}</td>
                  <td style={{ padding: '10px 14px', color: '#64748b' }}>{node.path || '-'}</td>
                  <td style={{ padding: '10px 14px' }}>
                    {node.permission ? <code>{node.permission}</code> : '-'}
                  </td>
                  <td style={{ padding: '10px 14px' }}>{node.sort}</td>
                  <td style={{ padding: '10px 14px' }}>{node.visible ? '是' : '否'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
