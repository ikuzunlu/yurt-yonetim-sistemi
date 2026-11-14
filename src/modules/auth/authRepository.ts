import { AppError } from '@/core/collection';
import { dbError, supabase, unwrap } from '@/core/supabase';
import { removePushToken } from '@/modules/notifications/notificationRepository';
import { getCurrentPushToken } from '@/modules/notifications/push';

import { fromProfileRow, type ProfileRow, type PublicUser, type Role } from './types';

/** Giriş hataları; ekranda mesajı aynen gösterilir. */
export class AuthError extends AppError {}

const PROFILE_COLUMNS = 'id, email, full_name, role, active, phone, emergency_contact';

/** FR-01: e-posta ve şifre ile giriş (Supabase Auth). Başarılıysa profili döndürür. */
export async function login(email: string, password: string): Promise<PublicUser> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !password) throw new AuthError('E-posta ve şifre zorunludur.');

  const { data, error } = await supabase.auth.signInWithPassword({ email: normalized, password });
  if (error) {
    if (/banned/i.test(error.message)) throw new AuthError('Hesabınız pasif durumda. Yurt görevlisiyle iletişime geçin.');
    if (/network|fetch/i.test(error.message)) throw new AuthError('Sunucuya ulaşılamıyor. İnternet bağlantını kontrol et.');
    // Kullanıcı yok / şifre yanlış ayrımı yapılmaz: hangi e-postaların kayıtlı olduğu sızmasın.
    throw new AuthError('E-posta veya şifre hatalı.');
  }
  const profile = await getProfile(data.user.id);
  if (!profile || !profile.active) {
    await supabase.auth.signOut();
    throw new AuthError('Hesabınız pasif durumda. Yurt görevlisiyle iletişime geçin.');
  }
  return profile;
}

export async function logout(): Promise<void> {
  // Çıkış yapılan hesabın bildirimleri bu telefona gelmeye devam etmesin.
  const token = getCurrentPushToken();
  if (token) await removePushToken(token).catch(() => {});
  await supabase.auth.signOut();
}

/** Oturumu açık kullanıcının profili (oturum yoksa null). */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) return null;
  const profile = await getProfile(id);
  return profile && profile.active ? profile : null;
}

async function getProfile(id: string): Promise<PublicUser | null> {
  const { data, error } = await supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', id).maybeSingle<ProfileRow>();
  if (error) throw dbError(error);
  return data ? fromProfileRow(data) : null;
}

/** Görevli için: pasifler dahil tüm kullanıcılar (isteğe bağlı rol filtresiyle), ada göre sıralı. */
export async function listUsers(role?: Role): Promise<PublicUser[]> {
  let q = supabase.from('profiles').select(PROFILE_COLUMNS).order('full_name');
  if (role) q = q.eq('role', role);
  const rows = unwrap(await q.returns<ProfileRow[]>());
  return rows.map(fromProfileRow).sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'));
}

/**
 * id -> kullanıcı eşlemesi; listelerde ad göstermek için. Öğrenciler başkalarının yalnızca
 * adını görebildiği için (NFR-07) public_profiles görünümünden okunur; e-posta boş gelir.
 */
export async function userMap(): Promise<Map<string, PublicUser>> {
  const rows = unwrap(
    await supabase
      .from('public_profiles')
      .select('id, full_name, role, active')
      .returns<{ id: string; full_name: string; role: Role; active: boolean }[]>(),
  );
  return new Map(rows.map((r) => [r.id, { id: r.id, email: '', fullName: r.full_name, role: r.role, active: r.active }]));
}

export interface NewStudentInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

/** FR-05: görevli yeni öğrenci hesabı oluşturur (veritabanındaki create_student fonksiyonu). */
export async function createStudent(input: NewStudentInput): Promise<PublicUser> {
  const { data, error } = await supabase.rpc('create_student', {
    p_full_name: input.fullName,
    p_email: input.email,
    p_password: input.password,
    p_phone: input.phone ?? null,
  });
  if (error) throw dbError(error, 'Hesap oluşturulamadı.');
  const created = await getProfile(data as string);
  if (!created) throw new AppError('Hesap oluşturuldu ama okunamadı.');
  return created;
}

/** FR-05: hesabı pasif/aktif yapar. Pasif hesap giriş yapamaz ve yatağı boşaltılır. */
export async function setActive(userId: string, active: boolean): Promise<void> {
  const { error } = await supabase.rpc('set_student_active', { p_student: userId, p_active: active });
  if (error) throw dbError(error);
}
