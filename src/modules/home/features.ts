import type { Href } from 'expo-router';

import type { Role } from '@/modules/auth/types';

export interface Feature {
  key: string;
  title: string;
  description: string;
  /** İlgili gereksinimler, ör. "FR-11" */
  refs: string;
  /** Yoksa kart "Yakında" olarak gösterilir. */
  href?: Href;
}

/** Her rolün ana ekranında görünen modüller. */
export const FEATURES_BY_ROLE: Record<Role, Feature[]> = {
  ogrenci: [
    { key: 'leave', title: 'İzin Talepleri', description: 'İzin iste, durumunu takip et', refs: 'FR-11, FR-14', href: '/student/leaves' },
    { key: 'faults', title: 'Arıza Bildir', description: 'Odandaki arızayı bildir', refs: 'FR-16', href: '/student/faults' },
    { key: 'announcements', title: 'Duyurular', description: 'Yurt duyuruları', refs: 'FR-24', href: '/announcements' },
    { key: 'menu', title: 'Yemek Menüsü', description: 'Haftanın menüsü', refs: 'FR-27', href: '/menu' },
    { key: 'room', title: 'Odam', description: 'Oda numaran ve oda arkadaşların', refs: 'FR-08', href: '/student/room' },
    { key: 'laundry', title: 'Çamaşırhane', description: 'Makine durumu ve rezervasyon', refs: 'FR-28, FR-29' },
  ],
  gorevli: [
    { key: 'leave-approvals', title: 'İzin Onayları', description: 'Bekleyen izin talepleri', refs: 'FR-12', href: '/staff/leaves' },
    { key: 'rooms', title: 'Oda Yönetimi', description: 'Doluluk ve yatak ataması', refs: 'FR-06, FR-07, FR-09', href: '/staff/rooms' },
    { key: 'announce', title: 'Duyurular', description: 'Duyuru yayınla, geçmişi gör', refs: 'FR-22, FR-25', href: '/announcements' },
    { key: 'menu-edit', title: 'Menü Gir', description: 'Haftalık yemek menüsü', refs: 'FR-26', href: '/staff/menu' },
    { key: 'students', title: 'Öğrenciler', description: 'Hesap oluştur, pasifleştir', refs: 'FR-05', href: '/staff/students' },
  ],
  teknik: [
    {
      key: 'fault-list',
      title: 'Arıza Talepleri',
      description: 'Sana düşen talepler ve durum güncelleme',
      refs: 'FR-18, FR-19',
      href: '/tech/faults',
    },
  ],
};
