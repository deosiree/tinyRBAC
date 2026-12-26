import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import {
  createUserApi,
  deleteUserApi,
  fetchRolesApi,
  fetchUsersApi,
  updateUserApi,
  type UserItem,
} from '../api/rbac';
import { Can } from '../components/Can';
import { useAuthStore } from '../stores/auth';

interface FormState {
  username: string;
  password: string;
  nickname: string;
  email: string;
  status: number;
  role_ids: number[];
}

const emptyForm: FormState = {
  username: '',
  password: '',
  nickname: '',
  email: '',
  status: 1,
  role_ids: [],
};

export function UsersPage() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const permissions = useAuthStore((s) => s.permissions);
  const canLoadRoles = permissions.includes('role:list');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState('');

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsersApi,
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['roles'],
    queryFn: fetchRolesApi,
    enabled: canLoadRoles,
  });

  const createMutation = useMutation({ mutationFn: createUserApi });
  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Parameters<typeof updateUserApi>[1] }) =>
      updateUserApi(id, body),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteUserApi,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  });

  const openCreate = () => {
    setEditingUser(null);
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (u: UserItem) => {
    setEditingUser(u);
    setForm({
      username: u.username,
      password: '',
      nickname: u.nickname,
      email: u.email,
      status: u.status,
      role_ids: u.roles?.map((r) => r.id) || [],
    });
    setFormError('');
    setModalOpen(true);
  };

  const toggleRole = (roleId: number) => {
    setForm((prev) => ({
      ...prev,
      role_ids: prev.role_ids.includes(roleId)
        ? prev.role_ids.filter((id) => id !== roleId)
        : [...prev.role_ids, roleId],
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      if (editingUser) {
        await updateMutation.mutateAsync({
          id: editingUser.id,
          body: {
            nickname: form.nickname,
            email: form.email,
            password: form.password || undefined,
            status: form.status,
            role_ids: form.role_ids,
          },
        });
      } else {
        await createMutation.mutateAsync({
          username: form.username,
          password: form.password,
          nickname: form.nickname,
          email: form.email,
          status: form.status,
          role_ids: form.role_ids,
        });
      }
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '保存失败');
    }
  };

  const handleDelete = async (u: UserItem) => {
    if (!window.confirm(`确认删除用户「${u.username}」吗？`)) return;
    try {
      await deleteMutation.mutateAsync(u.id);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '删除失败');
    }
  };

  const saving = createMutation.isPending || updateMutation.isPending;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>用户管理</h1>
        <Can code="user:create">
          <button
            type="button"
            onClick={openCreate}
            style={{
              padding: '8px 14px',
              borderRadius: 6,
              border: 'none',
              background: '#0f172a',
              color: '#ffffff',
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            + 新增用户
          </button>
        </Can>
      </div>

      {error && (
        <div style={{ color: '#dc2626', fontSize: 14 }}>
          {error instanceof Error ? error.message : '加载用户列表失败'}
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
                <th style={{ padding: '10px 14px' }}>用户名</th>
                <th style={{ padding: '10px 14px' }}>昵称</th>
                <th style={{ padding: '10px 14px' }}>邮箱</th>
                <th style={{ padding: '10px 14px' }}>角色</th>
                <th style={{ padding: '10px 14px' }}>状态</th>
                <th style={{ padding: '10px 14px' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '10px 14px' }}>{u.id}</td>
                  <td style={{ padding: '10px 14px', fontWeight: 600 }}>{u.username}</td>
                  <td style={{ padding: '10px 14px' }}>{u.nickname}</td>
                  <td style={{ padding: '10px 14px', color: '#64748b' }}>{u.email}</td>
                  <td style={{ padding: '10px 14px' }}>{u.roles?.map((r) => r.name).join('、') || '-'}</td>
                  <td style={{ padding: '10px 14px' }}>{u.status === 1 ? '启用' : '禁用'}</td>
                  <td style={{ padding: '10px 14px', display: 'flex', gap: 8 }}>
                    <Can code="user:edit">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        style={{ padding: '4px 10px', borderRadius: 4, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: 12 }}
                      >
                        编辑
                      </button>
                    </Can>
                    <Can code="user:delete">
                      <button
                        type="button"
                        disabled={currentUser?.id === u.id || deleteMutation.isPending}
                        onClick={() => void handleDelete(u)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 4,
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#dc2626',
                          cursor: currentUser?.id === u.id ? 'not-allowed' : 'pointer',
                          opacity: currentUser?.id === u.id ? 0.5 : 1,
                          fontSize: 12,
                        }}
                      >
                        删除
                      </button>
                    </Can>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 50,
          }}
        >
          <form
            onSubmit={handleSubmit}
            style={{
              width: 420,
              background: '#ffffff',
              borderRadius: 10,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
            }}
          >
            <h2 style={{ margin: 0, fontSize: 18 }}>{editingUser ? '编辑用户' : '新增用户'}</h2>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              用户名
              <input
                value={form.username}
                disabled={Boolean(editingUser)}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
                style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              {editingUser ? '新密码（留空则不修改）' : '密码（至少 6 位）'}
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={!editingUser}
                minLength={6}
                style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              昵称
              <input
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              邮箱
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              状态
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: Number(e.target.value) })}
                style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              >
                <option value={1}>启用</option>
                <option value={2}>禁用</option>
              </select>
            </label>

            {roles.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                <span>分配角色</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {roles.map((r) => (
                    <label key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input
                        type="checkbox"
                        checked={form.role_ids.includes(r.id)}
                        onChange={() => toggleRole(r.id)}
                      />
                      {r.name}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {formError && <div style={{ color: '#dc2626', fontSize: 13 }}>{formError}</div>}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ padding: '8px 14px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                style={{ padding: '8px 14px', borderRadius: 6, border: 'none', background: '#0f172a', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer' }}
              >
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
