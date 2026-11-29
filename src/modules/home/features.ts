import type { Href } from 'expo-router';

import type { AccentKey } from '@/core/theme';
import type { Role } from '@/modules/auth/types';

export interface Feature {
  key: string;
  title: string;
  description: string;
  /** Kartın rengi ve simgesi */
  accent: AccentKey;
  /** İlgili gereksinimler, ör. "FR-11" */
  refs: string;
  /** Yoksa kart "Yakında" olarak gösterilir. */
  href?: Href;
}

/** Her rolün ana ekranında görünen modüller. */
export const FEATURES_BY_ROLE: Record<Role, Feature[]> = {
  ogrenci: [
    { key: 'leave', title: 'İzinlerim', description: 'İzin iste, takip et', accent: 'leave', refs: 'FR-11, FR-14', href: '/student/leaves' },
    { key: 'faults', title: 'Arıza Bildir', description: 'Sorunu hemen ilet', accent: 'faults', refs: 'FR-16', href: '/student/faults' },
    { key: 'announcements', title: 'Duyurular', description: 'Yurttan haberler', accent: 'announcements', refs: 'FR-24', href: '/announcements' },
    { key: 'menu', title: 'Yemek Menüsü', description: 'Haftanın menüsü', accent: 'menu', refs: 'FR-27', href: '/menu' },
    { key: 'room', title: 'Odam', description: 'Oda ve oda arkadaşların', accent: 'room', refs: 'FR-08', href: '/student/room' },
    { key: 'laundry', title: 'Çamaşırhane', description: 'Makine ve rezervasyon', accent: 'laundry', refs: 'FR-28..FR-33', href: '/student/laundry' },
    { key: 'study', title: 'Etüt Salonu', description: 'Doluluk, QR giriş-çıkış', accent: 'study', refs: 'FR-34, FR-35', href: '/student/study' },
  ],
  gorevli: [
    { key: 'leave-approvals', title: 'İzin Onayları', description: 'Bekleyen talepler', accent: 'leave', refs: 'FR-12', href: '/staff/leaves' },
    { key: 'rooms', title: 'Oda Yönetimi', description: 'Doluluk ve atama', accent: 'room', refs: 'FR-06, FR-07, FR-09', href: '/staff/rooms' },
    { key: 'announce', title: 'Duyurular', description: 'Yayınla ve gör', accent: 'announcements', refs: 'FR-22, FR-25', href: '/announcements' },
    { key: 'menu-edit', title: 'Menü Gir', description: 'Haftalık menü', accent: 'menu', refs: 'FR-26', href: '/staff/menu' },
    { key: 'students', title: 'Öğrenciler', description: 'Hesap aç, yönet', accent: 'students', refs: 'FR-05', href: '/staff/students' },
    { key: 'qr-codes', title: 'QR Kodları', description: 'Makine ve etüt QR', accent: 'laundry', refs: 'FR-30, FR-34', href: '/staff/qr-codes' },
  ],
  teknik: [
    { key: 'fault-list', title: 'Arıza Talepleri', description: 'Sana atanan işler', accent: 'faults', refs: 'FR-18, FR-19', href: '/tech/faults' },
  ],
};
