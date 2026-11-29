import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { supabase } from '@/core/supabase';
import { useSession } from '@/modules/auth/SessionContext';

import { countUnread, savePushToken, type NotificationKind } from './notificationRepository';
import { registerForPush } from './push';

interface NotificationsValue {
  /** Okunmamış bildirim sayısı (zil rozeti) */
  unread: number;
  /** Ekranlar bildirim okuduktan sonra sayıyı tazelemek için çağırır. */
  refresh: () => void;
}

const NotificationsContext = createContext<NotificationsValue>({ unread: 0, refresh: () => {} });

/** Bildirim türüne göre açılacak ekran (öğrenci tarafı). */
export function routeFor(kind: NotificationKind) {
  if (kind === 'izin') return '/student/leaves' as const;
  if (kind === 'ariza') return '/student/faults' as const;
  if (kind === 'camasir') return '/student/laundry' as const;
  return '/announcements' as const;
}

/**
 * Giriş yapan kullanıcının bildirimleri:
 * - okunmamış sayısını tutar ve Supabase Realtime ile yeni bildirim gelince anında artırır,
 * - telefonda push izni ister ve cihaz token'ını veritabanına kaydeder,
 * - push bildirimine dokunulunca ilgili ekranı açar.
 */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const [unread, setUnread] = useState(0);
  const userId = user?.id ?? null;

  const refresh = useCallback(() => {
    if (!userId) return setUnread(0);
    countUnread(userId)
      .then(setUnread)
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    refresh();
    if (!userId) return;

    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => refresh(),
      )
      .subscribe();

    registerForPush().then((token) => {
      if (token) savePushToken(userId, token).catch(() => {});
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, refresh]);

  // Push bildirimine dokununca ilgili ekrana git.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const kind = response.notification.request.content.data?.kind as NotificationKind | undefined;
      if (kind) router.push(routeFor(kind));
    });
    return () => sub.remove();
  }, []);

  const value = useMemo(() => ({ unread, refresh }), [unread, refresh]);
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications(): NotificationsValue {
  return useContext(NotificationsContext);
}
