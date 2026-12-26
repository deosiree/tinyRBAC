import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Can } from './Can';
import { useAuthStore } from '../stores/auth';

describe('Can component', () => {
  afterEach(() => {
    cleanup();
    useAuthStore.setState({ permissions: [] });
  });

  it('renders children when user has the required permission', () => {
    useAuthStore.setState({ permissions: ['user:create', 'user:list'] });
    render(
      <Can code="user:create">
        <button>新增用户</button>
      </Can>,
    );
    expect(screen.getByText('新增用户')).toBeTruthy();
  });

  it('renders fallback when user lacks the required permission', () => {
    useAuthStore.setState({ permissions: ['user:list'] });
    render(
      <Can code="user:delete" fallback={<span>无权限</span>}>
        <button>删除用户</button>
      </Can>,
    );
    expect(screen.queryByText('删除用户')).toBeNull();
    expect(screen.getByText('无权限')).toBeTruthy();
  });
});
