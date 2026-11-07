import * as Crypto from 'expo-crypto';

/**
 * Şifreler düz metin olarak saklanmaz (NFR-04): her kullanıcıya rastgele bir
 * "salt" üretilir ve SHA-256(salt + şifre) saklanır.
 * Not: Gerçek bir sunucuda bcrypt/argon2 kullanılmalıdır; Expo Go'da yerel
 * çalışan bu sürümde expo-crypto'nun sunduğu SHA-256 kullanılıyor.
 */
export function newSalt(): string {
  return Crypto.randomUUID();
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + password);
}

export function newId(): string {
  return Crypto.randomUUID();
}
