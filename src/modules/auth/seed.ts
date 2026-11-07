import type { Role } from './types';

/**
 * Geliştirme ve demo için hazır test hesapları.
 * Uygulama ilk açıldığında bu hesaplar yerel depoya (şifreleri hash'lenerek) yazılır.
 */
export interface SeedUser {
  email: string;
  password: string;
  fullName: string;
  role: Role;
  phone?: string;
}

export const SEED_USERS: SeedUser[] = [
  { email: 'ogrenci@yurt.edu.tr', password: 'ogrenci123', fullName: 'Ahmet Yılmaz', role: 'ogrenci', phone: '0555 000 00 01' },
  { email: 'ogrenci2@yurt.edu.tr', password: 'ogrenci123', fullName: 'Mehmet Kaya', role: 'ogrenci', phone: '0555 000 00 02' },
  { email: 'gorevli@yurt.edu.tr', password: 'gorevli123', fullName: 'Osman Kalkan', role: 'gorevli' },
  { email: 'teknik@yurt.edu.tr', password: 'teknik123', fullName: 'Hasan Çelik', role: 'teknik' },
];
