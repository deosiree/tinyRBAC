import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RequirePerm } from './components/RequirePerm';
import { AdminLayout } from './layouts/AdminLayout';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MenusPage } from './pages/MenusPage';
import { RolesPage } from './pages/RolesPage';
import { UsersPage } from './pages/UsersPage';
import { useAuthStore } from './stores/auth';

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
          <Route
            path="system/users"
            element={
              <RequirePerm code="user:list">
                <UsersPage />
              </RequirePerm>
            }
          />
          <Route
            path="system/roles"
            element={
              <RequirePerm code="role:list">
                <RolesPage />
              </RequirePerm>
            }
          />
          <Route
            path="system/menus"
            element={
              <RequirePerm code="menu:list">
                <MenusPage />
              </RequirePerm>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
