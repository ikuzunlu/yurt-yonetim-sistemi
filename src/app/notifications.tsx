import { router } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, EmptyState, IconBubble, Meta, Row, Screen } from '@/components/ui';
import { formatDateTime } from '@/core/dates';
import { ACCENTS, useColors, type IconName } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { routeFor, useNotifications } from '@/modules/notifications/NotificationsContext';
import {
  listNotifications,
  markAllRead,
  markRead,
  type AppNotification,
  type NotificationKind,
} from '@/modules/notifications/notificationRepository';

const KIND_STYLE: Record<NotificationKind, { icon: IconName; color: string }> = {
  izin: { icon: ACCENTS.leave.icon, color: ACCENTS.leave.color },
  duyuru: { icon: ACCENTS.announcements.icon, color: ACCENTS.announcements.color },
  ariza: { icon: ACCENTS.faults.icon, color: ACCENTS.faults.color },
  camasir: { icon: ACCENTS.laundry.icon, color: ACCENTS.laundry.color },
};

/** FR-13 / FR-20 / FR-23: kullanıcının bildirimleri, yeniden eskiye; okunmamışlar vurgulu. */
export default function NotificationsScreen() {
  return <RoleGate roles={['ogrenci', 'gorevli', 'teknik']}>{(user) => <NotificationList user={user} />}</RoleGate>;
}

function NotificationList({ user }: { user: PublicUser }) {
  const { refresh } = useNotifications();
  const load = useCallback(() => listNotifications(user.id), [user.id]);
  const { data, reload } = useFocusData(load);
  const unread = data?.filter((n) => !n.read).length ?? 0;

  async function open(n: AppNotification) {
    if (!n.read) await markRead(n.id).catch(() => {});
    refresh();
    if (user.role === 'ogrenci') router.push(routeFor(n.kind));
    else reload();
  }

  async function readAll() {
    await markAllRead(user.id).catch(() => {});
    refresh();
    reload();
  }

  return (
    <Screen
      title="Bildirimler"
      subtitle={unread ? `${unread} okunmamış bildirim` : 'Hepsi okundu'}
      accent="announcements"
      onRefresh={reload}>
      {unread > 0 && <Button small variant="soft" icon="checkmark-done" title="Tümünü okundu işaretle" onPress={readAll} />}
      {data?.length === 0 && <EmptyState icon="notifications-off-outline" text="Henüz bildirimin yok." />}
      {data?.map((n) => <NotificationCard key={n.id} n={n} onPress={() => open(n)} />)}
    </Screen>
  );
}

function NotificationCard({ n, onPress }: { n: AppNotification; onPress: () => void }) {
  const c = useColors();
  const s = KIND_STYLE[n.kind];
  return (
    <Card onPress={onPress} stripe={n.read ? undefined : s.color} style={n.read ? { opacity: 0.7 } : undefined}>
      <Row style={{ gap: 12, alignItems: 'flex-start' }}>
        <IconBubble icon={s.icon} color={s.color} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="subtitle" style={{ fontSize: 16 }}>
            {n.title}
          </AppText>
          <AppText>{n.body}</AppText>
          <Meta icon="time-outline">{formatDateTime(n.createdAt)}</Meta>
        </View>
        {!n.read && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary, marginTop: 6 }} />}
      </Row>
    </Card>
  );
}
