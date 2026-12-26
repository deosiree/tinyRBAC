import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/auth';

interface RequirePermProps {
  code: string;
  children: ReactNode;
}

export function RequirePerm({ code, children }: RequirePermProps) {
  const permissions = useAuthStore((s) => s.permissions);

  if (!permissions.includes(code)) {
    return (
      <div
        style={{
          background: '#ffffff',
          padding: 32,
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          maxWidth: 480,
        }}
      >
        <div style={{ fontSize: 32, fontWeight: 700, color: '#dc2626' }}>403</div>
        <h2 style={{ margin: '8px 0', fontSize: 18 }}>无权访问此页面</h2>
        <p style={{ margin: '0 0 16px', fontSize: 14, color: '#64748b' }}>
          当前账号缺少权限码 <code>{code}</code>，已被前端路由守卫拦截。
        </p>
        <Link
          to="/dashboard"
          style={{
            display: 'inline-block',
            padding: '8px 14px',
            borderRadius: 6,
            background: '#0f172a',
            color: '#ffffff',
            textDecoration: 'none',
            fontSize: 13,
          }}
        >
          返回仪表盘
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
