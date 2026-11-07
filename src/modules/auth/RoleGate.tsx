import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import { useSession } from './SessionContext';
import type { PublicUser, Role } from './types';

/**
 * NFR-06: ekranı yalnızca izin verilen rollere açar. Oturum yoksa girişe,
 * yetkisiz rolse ana ekrana yönlendirir.
 */
export function RoleGate({ roles, children }: { roles: Role[]; children: (user: PublicUser) => ReactNode }) {
  const { user, loading } = useSession();
  if (loading) return null;
  if (!user) return <Redirect href="/login" />;
  if (!roles.includes(user.role)) return <Redirect href="/home" />;
  return <>{children(user)}</>;
}
