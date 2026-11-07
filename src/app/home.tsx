import { Redirect } from 'expo-router';

import { useSession } from '@/modules/auth/SessionContext';
import { RoleHome } from '@/modules/home/RoleHome';

/** FR-02: giriş yapan kullanıcının rolüne göre ana ekran. */
export default function HomeScreen() {
  const { user, loading } = useSession();
  if (loading) return null;
  if (!user) return <Redirect href="/login" />;
  return <RoleHome user={user} />;
}
