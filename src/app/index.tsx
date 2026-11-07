import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useColors } from '@/core/theme';
import { useSession } from '@/modules/auth/SessionContext';

/** Açılış: oturum varsa ana ekrana, yoksa giriş ekranına yönlendirir. */
export default function Index() {
  const { user, loading } = useSession();
  const c = useColors();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background }}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }
  return <Redirect href={user ? '/home' : '/login'} />;
}
