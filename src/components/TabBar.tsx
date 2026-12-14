import { Ionicons } from '@expo/vector-icons';
import { router, usePathname, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { font, useColors, type IconName } from '@/core/theme';
import { useSession } from '@/modules/auth/SessionContext';
import type { Role } from '@/modules/auth/types';

interface TabItem {
  href: Href;
  path: string;
  label: string;
  icon: IconName;
  iconActive: IconName;
}

interface CenterAction {
  href: Href;
  label: string;
  icon: IconName;
}

const HOME: TabItem = { href: '/home', path: '/home', label: 'Özet', icon: 'grid-outline', iconActive: 'grid' };
const NEWS: TabItem = { href: '/announcements', path: '/announcements', label: 'Duyurular', icon: 'megaphone-outline', iconActive: 'megaphone' };
const PROFILE: TabItem = { href: '/profile', path: '/profile', label: 'Profil', icon: 'person-outline', iconActive: 'person' };

/** Her rolün alt sekmeleri; ortadaki yuvarlak düğme bir sekme değil, bir sayfa açar. */
export const TABS_BY_ROLE: Record<Role, { left: TabItem[]; center?: CenterAction; right: TabItem[] }> = {
  ogrenci: {
    left: [HOME, { href: '/student/leaves', path: '/student/leaves', label: 'İzinler', icon: 'calendar-outline', iconActive: 'calendar' }],
    center: { href: '/scan', label: 'QR okut', icon: 'qr-code-outline' },
    right: [NEWS, PROFILE],
  },
  gorevli: {
    left: [HOME, { href: '/staff/rooms', path: '/staff/rooms', label: 'Odalar', icon: 'bed-outline', iconActive: 'bed' }],
    center: { href: '/staff/announce', label: 'Duyuru yayınla', icon: 'add' },
    right: [NEWS, PROFILE],
  },
  teknik: {
    left: [HOME, { href: '/tech/faults', path: '/tech/faults', label: 'Arızalar', icon: 'construct-outline', iconActive: 'construct' }],
    right: [PROFILE],
  },
};

/** Alt çubuktan en son hangi sayfanın ne zaman açıldığı; sayfa geri oku gösterip göstermeyeceğine buna bakar. */
let lastTabOpen: { path: string; at: number } | null = null;

/** Alt çubuktan sekme açma: yığına eklemeden, animasyonsuz. Özet'e dönerken alttaki ana ekrana iner. */
export function goToTab(href: Href, path: string) {
  lastTabOpen = { path, at: Date.now() };
  if (path === '/home' && router.canDismiss()) router.dismissTo('/home');
  else router.replace(href);
}

/** Bu sayfa az önce alt çubuktan mı açıldı? (Ana ekrandaki kutudan ya da bildirimden açıldıysa hayır.) */
export function openedFromTabBar(path: string) {
  return !!lastTabOpen && lastTabOpen.path === path && Date.now() - lastTabOpen.at < 2000;
}

/** Alt sekme çubuğu: Özet, rolün ana sayfaları, Duyurular, Profil. */
export function TabBar() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { user } = useSession();
  if (!user) return null;
  const { left, center, right } = TABS_BY_ROLE[user.role];

  const renderTab = (t: TabItem) => {
    const active = pathname === t.path;
    return (
      <Pressable
        key={t.path}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={t.label}
        onPress={() => !active && goToTab(t.href, t.path)}
        style={styles.tab}>
        <Ionicons name={active ? t.iconActive : t.icon} size={24} color={active ? c.primary : c.textMuted} />
        <Text style={[styles.label, { color: active ? c.primary : c.textMuted }]}>{t.label}</Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.bar, { backgroundColor: c.surface, borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
      {left.map(renderTab)}
      {center && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={center.label}
          onPress={() => router.push(center.href)}
          style={styles.tab}>
          <View style={[styles.center, { backgroundColor: c.ink }]}>
            <Ionicons name={center.icon} size={26} color={c.onInk} />
          </View>
        </Pressable>
      )}
      {right.map(renderTab)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 50 },
  label: { fontSize: 11, ...font('medium') },
  center: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginTop: -20 },
});
