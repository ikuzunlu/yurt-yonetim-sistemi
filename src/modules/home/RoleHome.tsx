import { router } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Card } from '@/components/ui';
import { todayIso } from '@/core/dates';
import { radius, spacing, useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { useSession } from '@/modules/auth/SessionContext';
import { ROLE_LABELS, type PublicUser } from '@/modules/auth/types';
import { getMenu } from '@/modules/menu/menuRepository';

import { FEATURES_BY_ROLE } from './features';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

export function RoleHome({ user }: { user: PublicUser }) {
  const c = useColors();
  const { signOut } = useSession();
  const features = FEATURES_BY_ROLE[user.role];
  const today = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={{ gap: 2 }}>
          <AppText muted variant="caption">
            {today}
          </AppText>
          <AppText variant="title">
            {greeting()}, {user.fullName.split(' ')[0]}
          </AppText>
          <View style={[styles.badge, { backgroundColor: c.primary + '22' }]}>
            <AppText variant="caption" style={{ color: c.primary, fontWeight: '600' }}>
              {ROLE_LABELS[user.role]}
            </AppText>
          </View>
        </View>

        {user.role === 'ogrenci' && <TodayMenu />}

        <View style={styles.grid}>
          {features.map((f) => (
            <Card
              key={f.key}
              style={styles.tile}
              onPress={f.href ? () => router.push(f.href!) : undefined}>
              <AppText variant="subtitle">{f.title}</AppText>
              <AppText muted variant="caption">
                {f.description}
              </AppText>
              {!f.href && (
                <AppText variant="caption" style={{ color: c.warning, marginTop: spacing.sm }}>
                  Yakında · {f.refs}
                </AppText>
              )}
            </Card>
          ))}
        </View>

        <Button title="Çıkış yap" variant="outline" onPress={signOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

/** US-10: günün menüsü ana ekranda, tarihiyle. */
function TodayMenu() {
  const c = useColors();
  const load = useCallback(() => getMenu(todayIso()), []);
  const { data: menu, loaded } = useFocusData(load);
  if (!loaded) return null;

  return (
    <Card onPress={() => router.push('/menu')} style={{ borderColor: c.primary }}>
      <AppText variant="subtitle">Bugünün menüsü</AppText>
      {menu ? (
        <>
          <AppText muted variant="caption">
            Kahvaltı
          </AppText>
          <AppText>{menu.breakfast || '—'}</AppText>
          <AppText muted variant="caption">
            Akşam yemeği
          </AppText>
          <AppText>{menu.dinner || '—'}</AppText>
        </>
      ) : (
        <AppText muted>Bugün için menü girilmedi.</AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.xl },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    marginTop: spacing.xs,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { flexBasis: '47%', flexGrow: 1, gap: spacing.xs, minHeight: 110 },
});
