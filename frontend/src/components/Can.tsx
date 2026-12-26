import type { ReactNode } from 'react';
import { useAuthStore } from '../stores/auth';

interface CanProps {
  code: string;
  fallback?: ReactNode;
  children: ReactNode;
}

export function Can({ code, fallback = null, children }: CanProps) {
  const permissions = useAuthStore((s) => s.permissions);
  if (!permissions.includes(code)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
