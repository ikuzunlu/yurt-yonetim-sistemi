export type Role = 'ogrenci' | 'gorevli' | 'teknik';

export const ROLE_LABELS: Record<Role, string> = {
  ogrenci: 'Öğrenci',
  gorevli: 'Yurt Görevlisi',
  teknik: 'Teknik Personel',
};

/**
 * Ekranlara verilen kullanıcı (profiles tablosu). Şifre burada yoktur; şifreler
 * Supabase Auth'ta bcrypt ile saklanır (NFR-04).
 */
export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  active: boolean;
  phone?: string;
  emergencyContact?: string;
}

/** Veritabanındaki profiles satırı */
export interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  active: boolean;
  phone: string | null;
  emergency_contact: string | null;
}

export function fromProfileRow(r: ProfileRow): PublicUser {
  return {
    id: r.id,
    email: r.email,
    fullName: r.full_name,
    role: r.role,
    active: r.active,
    phone: r.phone ?? undefined,
    emergencyContact: r.emergency_contact ?? undefined,
  };
}
