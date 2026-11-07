import { hashPassword, newId, newSalt } from '@/core/crypto';
import { readJson, writeJson } from '@/core/storage';

import { SEED_USERS } from './seed';
import { toPublic, type PublicUser, type User } from './types';

const USERS_KEY = 'users';
const SEEDED_KEY = 'users:seeded';

export class AuthError extends Error {}

/** İlk açılışta test hesaplarını oluşturur. Daha önce oluşturulduysa bir şey yapmaz. */
export async function ensureSeeded(): Promise<void> {
  const seeded = await readJson<boolean>(SEEDED_KEY, false);
  if (seeded) return;
  const users: User[] = [];
  for (const s of SEED_USERS) {
    const salt = newSalt();
    users.push({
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
  await writeJson(USERS_KEY, users);
  await writeJson(SEEDED_KEY, true);
}

async function allUsers(): Promise<User[]> {
  return readJson<User[]>(USERS_KEY, []);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** FR-01: e-posta ve şifre ile giriş. Başarılıysa şifresiz kullanıcıyı döndürür. */
export async function login(email: string, password: string): Promise<PublicUser> {
  const normalized = normalizeEmail(email);
  if (!normalized || !password) throw new AuthError('E-posta ve şifre zorunludur.');

  const user = (await allUsers()).find((u) => u.email === normalized);
  // Kullanıcı yok / şifre yanlış ayrımı yapılmaz: hangi e-postaların kayıtlı olduğu sızmasın.
  if (!user || (await hashPassword(password, user.salt)) !== user.passwordHash) {
    throw new AuthError('E-posta veya şifre hatalı.');
  }
  if (!user.active) throw new AuthError('Hesabınız pasif durumda. Yurt görevlisiyle iletişime geçin.');
  return toPublic(user);
}

export async function getUserById(id: string): Promise<PublicUser | null> {
  const user = (await allUsers()).find((u) => u.id === id);
  return user && user.active ? toPublic(user) : null;
}
