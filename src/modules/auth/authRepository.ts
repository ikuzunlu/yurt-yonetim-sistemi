import { AppError, collection } from '@/core/collection';
import { hashPassword, newId, newSalt } from '@/core/crypto';
import { readJson, writeJson } from '@/core/storage';

import { SEED_USERS } from './seed';
import { toPublic, type PublicUser, type Role, type User } from './types';

const users = collection<User>('users');
const SEEDED_KEY = 'users:seeded';

/** Giriş hataları; ekranda mesajı aynen gösterilir. */
export class AuthError extends AppError {}

/** İlk açılışta test hesaplarını oluşturur. Daha önce oluşturulduysa bir şey yapmaz. */
export async function ensureSeeded(): Promise<void> {
  if (await readJson<boolean>(SEEDED_KEY, false)) return;
  const list: User[] = [];
  for (const s of SEED_USERS) {
    const salt = newSalt();
    list.push({
      id: newId(),
      email: s.email,
      fullName: s.fullName,
      role: s.role,
      phone: s.phone,
      active: true,
      salt,
      passwordHash: await hashPassword(s.password, salt),
    });
  }
  await users.replaceAll(list);
  await writeJson(SEEDED_KEY, true);
}

/**
 * Önceki sürümde görevli test hesabının adı "Ayşe Demir" idi; zaten kurulu cihazlarda
 * bu hesabın adı seed.ts'deki güncel adla değiştirilir. Kullanıcının değiştirdiği adlara dokunmaz.
 */
export async function renameLegacySeedUsers(): Promise<void> {
  const legacy: Record<string, string> = { 'gorevli@yurt.edu.tr': 'Ayşe Demir' };
  for (const u of await users.all()) {
    const current = SEED_USERS.find((s) => s.email === u.email);
    if (current && legacy[u.email] === u.fullName) await users.update(u.id, { fullName: current.fullName });
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** FR-01: e-posta ve şifre ile giriş. Başarılıysa şifresiz kullanıcıyı döndürür. */
export async function login(email: string, password: string): Promise<PublicUser> {
  const normalized = normalizeEmail(email);
  if (!normalized || !password) throw new AuthError('E-posta ve şifre zorunludur.');

  const user = (await users.all()).find((u) => u.email === normalized);
  // Kullanıcı yok / şifre yanlış ayrımı yapılmaz: hangi e-postaların kayıtlı olduğu sızmasın.
  if (!user || (await hashPassword(password, user.salt)) !== user.passwordHash) {
    throw new AuthError('E-posta veya şifre hatalı.');
  }
  if (!user.active) throw new AuthError('Hesabınız pasif durumda. Yurt görevlisiyle iletişime geçin.');
  return toPublic(user);
}

export async function getUserById(id: string): Promise<PublicUser | null> {
  const user = await users.get(id);
  return user && user.active ? toPublic(user) : null;
}

/** Pasif hesaplar dahil tüm kullanıcılar (isteğe bağlı rol filtresiyle), ada göre sıralı. */
export async function listUsers(role?: Role): Promise<PublicUser[]> {
  return (await users.all())
    .filter((u) => !role || u.role === role)
    .map(toPublic)
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'));
}

/** id -> kullanıcı eşlemesi; listelerde ad göstermek için. */
export async function userMap(): Promise<Map<string, PublicUser>> {
  return new Map((await users.all()).map((u) => [u.id, toPublic(u)]));
}

export interface NewStudentInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** FR-05: görevli yeni öğrenci hesabı oluşturur. */
export async function createStudent(input: NewStudentInput): Promise<PublicUser> {
  const fullName = input.fullName.trim();
  const email = normalizeEmail(input.email);
  if (fullName.length < 3) throw new AppError('Ad soyad en az 3 karakter olmalı.');
  if (!EMAIL_RE.test(email)) throw new AppError('Geçerli bir e-posta adresi girin.');
  if (input.password.length < 6) throw new AppError('Şifre en az 6 karakter olmalı.');
  if ((await users.all()).some((u) => u.email === email)) {
    throw new AppError('Bu e-posta ile kayıtlı bir hesap zaten var.');
  }
  const salt = newSalt();
  const user: User = {
    id: newId(),
    email,
    fullName,
    role: 'ogrenci',
    phone: input.phone?.trim() || undefined,
    active: true,
    salt,
    passwordHash: await hashPassword(input.password, salt),
  };
  await users.insert(user);
  return toPublic(user);
}

/** FR-05: hesabı pasif/aktif yapar. Pasif hesap giriş yapamaz. */
export async function setActive(userId: string, active: boolean): Promise<void> {
  await users.update(userId, { active });
}
