import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './layouts/AdminLayout';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { useAuthStore } from './stores/auth';

function PlaceholderPage({ title }: { title: string }) {
  return <div style={{ fontSize: 18, fontWeight: 600 }}>{title}（按需扩展业务页面）</div>;
}

export function App() {
  const { user, ready, bootstrap } = useAuthStore();

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  if (!ready) {
    return <div style={{ padding: 24 }}>加载中...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
        <Route path="/" element={user ? <AdminLayout /> : <Navigate to="/login" replace />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="system/users" element={<PlaceholderPage title="用户管理" />} />
          <Route path="system/roles" element={<PlaceholderPage title="角色管理" />} />
          <Route path="system/menus" element={<PlaceholderPage title="菜单管理" />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
