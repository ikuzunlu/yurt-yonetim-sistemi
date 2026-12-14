import { View } from 'react-native';

import { ThemeOptions } from '@/components/ThemeToggle';
import { AppText, Avatar, Button, Card, Meta, Screen, SectionTitle } from '@/components/ui';
import { spacing } from '@/core/theme';
import { RoleGate } from '@/modules/auth/RoleGate';
import { useSession } from '@/modules/auth/SessionContext';
import { ROLE_LABELS, type PublicUser } from '@/modules/auth/types';

/** Profil sekmesi: hesap bilgileri, görünüm (açık/koyu) ve çıkış. */
export default function ProfileScreen() {
  return <RoleGate roles={['ogrenci', 'gorevli', 'teknik']}>{(user) => <Profile user={user} />}</RoleGate>;
}

function Profile({ user }: { user: PublicUser }) {
  const { signOut } = useSession();
  return (
    <Screen title="Profil" tab>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Avatar name={user.fullName} size={56} strong />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="subtitle">{user.fullName}</AppText>
          <AppText muted>{ROLE_LABELS[user.role]}</AppText>
        </View>
      </Card>
      <Card>
        <Meta icon="mail-outline">{user.email}</Meta>
        {user.phone ? <Meta icon="call-outline">{user.phone}</Meta> : null}
        {user.emergencyContact ? <Meta icon="people-outline">Acil durumda: {user.emergencyContact}</Meta> : null}
      </Card>

      <SectionTitle>Görünüm</SectionTitle>
      <ThemeOptions />

      <Button title="Çıkış yap" icon="log-out-outline" variant="outline" onPress={signOut} style={{ marginTop: spacing.md }} />
    </Screen>
  );
}
