import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, useColors } from '@/core/theme';
import { useNotifications } from '@/modules/notifications/NotificationsContext';

/** Ana ekrandaki zil: okunmamış bildirim sayısını gösterir, dokununca bildirim listesini açar. */
export function NotificationBell() {
  const c = useColors();
  const { unread } = useNotifications();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread ? `Bildirimler, ${unread} okunmamış` : 'Bildirimler'}
      onPress={() => router.push('/notifications')}
      style={({ pressed }) => [styles.button, { backgroundColor: c.surface, opacity: pressed ? 0.7 : 1 }]}>
      <Ionicons name="notifications-outline" size={21} color={c.text} />
      {unread > 0 && (
        <View style={[styles.badge, { backgroundColor: c.danger, borderColor: c.surface }]}>
          <Text style={[styles.badgeText, { color: '#FFFFFF' }]}>{unread > 99 ? '99+' : unread}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, ...font('semibold') },
});
