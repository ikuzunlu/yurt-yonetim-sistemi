import type { Role } from '@/modules/auth/types';

export interface Feature {
  key: string;
  title: string;
  description: string;
  /** İlgili gereksinimler, ör. "FR-11" */
  refs: string;
}

/** Her rolün ana ekranında görünen modüller. Henüz yapılmayanlar "Yakında" görünür. */
export const FEATURES_BY_ROLE: Record<Role, Feature[]> = {
  ogrenci: [
    { key: 'menu', title: 'Yemek Menüsü', description: 'Günün ve haftanın menüsü', refs: 'FR-27' },
    { key: 'announcements', title: 'Duyurular', description: 'Yurt duyuruları', refs: 'FR-24' },
    { key: 'leave', title: 'İzin Talepleri', description: 'İzin iste, durumunu takip et', refs: 'FR-11, FR-14' },
    { key: 'faults', title: 'Arıza Bildir', description: 'Odandaki arızayı bildir', refs: 'FR-16' },
    { key: 'room', title: 'Odam', description: 'Oda numaran ve oda arkadaşların', refs: 'FR-08' },
    { key: 'laundry', title: 'Çamaşırhane', description: 'Makine durumu ve rezervasyon', refs: 'FR-28, FR-29' },
  ],
  gorevli: [
    { key: 'leave-approvals', title: 'İzin Onayları', description: 'Bekleyen izin talepleri', refs: 'FR-12' },
    { key: 'rooms', title: 'Oda Yönetimi', description: 'Oda ve yatak ataması', refs: 'FR-06, FR-07' },
    { key: 'announce', title: 'Duyuru Yayınla', description: 'Tüm yurda veya bir kata duyuru', refs: 'FR-22' },
    { key: 'menu-edit', title: 'Menü Gir', description: 'Haftalık yemek menüsü', refs: 'FR-26' },
    { key: 'students', title: 'Öğrenciler', description: 'Hesap oluştur, pasifleştir', refs: 'FR-05' },
  ],
  teknik: [
    { key: 'fault-list', title: 'Arıza Talepleri', description: 'Sana düşen talepler', refs: 'FR-18' },
    { key: 'fault-status', title: 'Durum Güncelle', description: 'Beklemede / İşlemde / Çözüldü', refs: 'FR-19' },
  ],
};
