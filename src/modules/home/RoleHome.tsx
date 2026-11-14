import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotificationBell } from '@/components/NotificationBell';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AppText, Card, IconBubble } from '@/components/ui';
import { todayIso } from '@/core/dates';
import { ACCENTS, radius, spacing, tint, useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { useSession } from '@/modules/auth/SessionContext';
import { ROLE_LABELS, type PublicUser } from '@/modules/auth/types';
import { listAssignedFaults } from '@/modules/faults/faultRepository';
import { listPendingLeaves } from '@/modules/leave/leaveRepository';
import { getMenu } from '@/modules/menu/menuRepository';

import { FEATURES_BY_ROLE } from './features';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return 'İyi geceler';
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toLocaleUpperCase('tr-TR'))
    .join('');
}

/** Kartların köşesinde gösterilecek sayılar (bekleyen iş vb.). */
async function loadCounts(user: PublicUser): Promise<Record<string, number>> {
  if (user.role === 'gorevli') return { 'leave-approvals': (await listPendingLeaves()).length };
  if (user.role === 'teknik') {
    return { 'fault-list': (await listAssignedFaults(user.id)).filter((f) => f.status !== 'cozuldu').length };
  }
  return {};
}

export function RoleHome({ user }: { user: PublicUser }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { signOut } = useSession();
  const features = FEATURES_BY_ROLE[user.role];
  const today = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
  const load = useCallback(() => loadCounts(user), [user]);
  const { data: counts } = useFocusData(load);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingBottom: 40 }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={c.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + spacing.lg }]}>
        <View style={[styles.blob, { top: -60, right: -40, width: 180, height: 180 }]} />
        <View style={[styles.blob, { bottom: -70, left: 40, width: 140, height: 140 }]} />

        <View style={styles.heroTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(user.fullName)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.date}>{today}</Text>
            <View style={styles.rolePill}>
              <Text style={styles.roleText}>{ROLE_LABELS[user.role]}</Text>
            </View>
          </View>
          <NotificationBell />
          <ThemeToggle />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Çıkış yap"
            onPress={signOut}
            style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.7 : 1 }]}>
            <Ionicons name="log-out-outline" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        <Text style={styles.greeting}>
          {greeting()},{'\n'}
          {user.fullName.split(' ')[0]} 👋
        </Text>
      </LinearGradient>

      {/* Öğrencide menü kartı başlığın üstüne biner; diğer rollerde içerik başlığın altından başlar. */}
      <View style={[styles.body, user.role !== 'ogrenci' && { marginTop: spacing.lg }]}>
        {user.role === 'ogrenci' && <TodayMenu />}

        <AppText variant="subtitle" style={{ marginTop: spacing.sm }}>
          Hızlı erişim
        </AppText>
        <View style={styles.grid}>
          {features.map((f) => {
            const a = ACCENTS[f.accent];
            const count = counts?.[f.key] ?? 0;
            return (
              <Card
                key={f.key}
                style={{ ...styles.tile, ...(f.href ? {} : { opacity: 0.6 }) }}
                onPress={f.href ? () => router.push(f.href!) : undefined}>
                <View style={styles.tileTop}>
                  <IconBubble icon={a.icon} color={a.color} />
                  {count > 0 && (
                    <View style={[styles.count, { backgroundColor: c.danger }]}>
                      <Text style={styles.countText}>{count}</Text>
                    </View>
                  )}
                  {!f.href && (
                    <View style={[styles.soon, { backgroundColor: tint(c.warning, 0.16) }]}>
                      <Text style={{ color: c.warning, fontSize: 11, fontWeight: '700' }}>Yakında</Text>
                    </View>
                  )}
                </View>
                <AppText variant="subtitle" style={{ marginTop: spacing.sm }}>
                  {f.title}
                </AppText>
                <AppText muted variant="caption">
                  {f.description}
                </AppText>
              </Card>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

/** US-10: günün menüsü ana ekranda, tarihiyle. */
function TodayMenu() {
  const c = useColors();
  const accent = ACCENTS.menu.color;
  const load = useCallback(() => getMenu(todayIso()), []);
  const { data: menu, loaded } = useFocusData(load);
  if (!loaded) return null;

  return (
    <Card onPress={() => router.push('/menu')} style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <IconBubble icon="restaurant" color={accent} size={40} />
        <View style={{ flex: 1 }}>
          <AppText variant="subtitle">Bugünün menüsü</AppText>
          <AppText muted variant="caption">
            Tüm haftayı görmek için dokun
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={20} color={c.textMuted} />
      </View>
      {menu ? (
        <View style={{ gap: spacing.sm }}>
          <MealRow icon="sunny" color="#F59E0B" label="Kahvaltı" text={menu.breakfast} />
          <MealRow icon="moon" color="#6366F1" label="Akşam" text={menu.dinner} />
        </View>
      ) : (
        <AppText muted>Bugün için menü girilmedi.</AppText>
      )}
    </Card>
  );
}

function MealRow({ icon, color, label, text }: { icon: 'sunny' | 'moon'; color: string; label: string; text: string }) {
  const c = useColors();
  return (
    <View style={[styles.meal, { backgroundColor: c.surfaceAlt }]}>
      <Ionicons name={icon} size={18} color={color} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <AppText variant="caption" muted style={{ fontWeight: '700' }}>
          {label}
        </AppText>
        <AppText>{text || '—'}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 56,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
    gap: spacing.xl,
  },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.10)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 17 },
  date: { color: 'rgba(255,255,255,0.85)', fontSize: 13, textTransform: 'capitalize' },
  rolePill: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  roleText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', letterSpacing: -0.5, lineHeight: 36 },
  body: { paddingHorizontal: spacing.lg, marginTop: -32, gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { flexBasis: '46%', flexGrow: 1, minHeight: 140 },
  tileTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  count: { minWidth: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  countText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  soon: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  meal: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
});
