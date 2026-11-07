export type Role = 'ogrenci' | 'gorevli' | 'teknik';

export const ROLE_LABELS: Record<Role, string> = {
  ogrenci: 'Öğrenci',
  gorevli: 'Yurt Görevlisi',
  teknik: 'Teknik Personel',
};

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  active: boolean;
  phone?: string;
  emergencyContact?: string;
  passwordHash: string;
  salt: string;
}

/** Ekranlara verilen, şifre bilgisi içermeyen kullanıcı. */
export type PublicUser = Omit<User, 'passwordHash' | 'salt'>;

export function toPublic(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    active: user.active,
    phone: user.phone,
    emergencyContact: user.emergencyContact,
  };
}
