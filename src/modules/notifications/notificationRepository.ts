import { dbError, supabase, unwrap } from '@/core/supabase';

export type NotificationKind = 'izin' | 'duyuru' | 'ariza' | 'camasir';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  refId: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  ref_id: string | null;
  read_at: string | null;
  created_at: string;
}

export function fromNotificationRow(r: NotificationRow): AppNotification {
  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    body: r.body,
    refId: r.ref_id,
    read: r.read_at !== null,
    createdAt: r.created_at,
  };
}

const COLUMNS = 'id, user_id, kind, title, body, ref_id, read_at, created_at';

/**
 * Bildirimler veritabanındaki tetikleyicilerle oluşur (izin sonuçlanınca, duyuru yayınlanınca,
 * arıza durumu değişince). Uygulama yalnızca okur ve "okundu" işaretler.
 */
export async function listNotifications(userId: string): Promise<AppNotification[]> {
  const rows = unwrap(
    await supabase
      .from('notifications')
      .select(COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100)
      .returns<NotificationRow[]>(),
  );
  return rows.map(fromNotificationRow);
}

export async function countUnread(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('read_at', null);
  if (error) throw dbError(error);
  return count ?? 0;
}

export async function markRead(id: string): Promise<void> {
  const { error } = await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
  if (error) throw dbError(error);
}

export async function markAllRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('read_at', null);
  if (error) throw dbError(error);
}

/** Bu cihazın push token'ını kullanıcıya bağlar (aynı token başka kullanıcıdaysa devralınır). */
export async function savePushToken(userId: string, token: string): Promise<void> {
  // Cihaz daha önce başka bir hesapla kullanıldıysa eski kayıt RLS yüzünden görünmez; bu yüzden
  // önce kendi kaydımızı upsert ederiz. Çakışma olursa eski hesap çıkışta token'ı zaten siler.
  const { error } = await supabase
    .from('push_tokens')
    .upsert({ token, user_id: userId, updated_at: new Date().toISOString() });
  if (error) throw dbError(error);
}

export async function removePushToken(token: string): Promise<void> {
  await supabase.from('push_tokens').delete().eq('token', token);
}
