import * as announcements from './announcements/announcementRepository';
import * as auth from './auth/authRepository';
import * as menu from './menu/menuRepository';
import { ensureDemoStudents } from './demoStudents';
import * as rooms from './rooms/roomRepository';

/**
 * Uygulama açılışında demo verisini hazırlar. Her modülün kendi "seeded" bayrağı
 * olduğu için önceki sürümden kalan cihazlarda yalnızca eksik modüller eklenir.
 * Sıra önemli: odalar, test öğrencilerini e-postalarından bulur.
 */
export async function ensureAllSeeded(): Promise<void> {
  await auth.ensureSeeded();
  await auth.renameLegacySeedUsers();
  await rooms.ensureSeeded();
  await menu.ensureSeeded();
  await announcements.ensureSeeded();
  await ensureDemoStudents();
}
