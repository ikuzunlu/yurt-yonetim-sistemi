-- =====================================================================
-- 2 haftalık yemek menüsü (23 Kasım – 6 Aralık 2026), KYK yurt düzeninde: kahvaltı + akşam yemeği.
-- Kerebi Gazi KYK Erkek Öğrenci Yurdu (Konya) için hazırlanmıştır; yurdun resmî listesi internette
-- yayınlanmadığından KYK menülerindeki tipik düzen ve Konya mutfağından yemekler esas alınmıştır.
-- Tekrar çalıştırılırsa aynı günlerin menüsü güncellenir.
-- =====================================================================
insert into public.menu_days (day, breakfast, dinner) values
  -- 1. hafta
  ('2026-11-23', 'Haşlanmış yumurta, beyaz peynir, siyah zeytin, domates-salatalık, bal, çay',
                 'Mercimek çorbası, tavuk sote, pirinç pilavı, cacık'),
  ('2026-11-24', 'Menemen, kaşar peyniri, yeşil zeytin, vişne reçeli, çay',
                 'Ezogelin çorbası, kuru fasulye, bulgur pilavı, turşu'),
  ('2026-11-25', 'Patates kızartması, beyaz peynir, siyah zeytin, tahin-pekmez, çay',
                 'Yayla çorbası, fırın köfte, patates püresi, mevsim salata'),
  ('2026-11-26', 'Sucuklu yumurta, üçgen peynir, domates-salatalık, çay',
                 'Domates çorbası, etli nohut, pirinç pilavı, ayran'),
  ('2026-11-27', 'Haşlanmış yumurta, krem peynir, zeytin ezmesi, bal-tereyağı, çay',
                 'Tarhana çorbası, tavuk döner, bulgur pilavı, şekerpare'),
  ('2026-11-28', 'Omlet, beyaz peynir, siyah zeytin, domates-salatalık, çay',
                 'Şehriye çorbası, etli türlü, makarna, yoğurt'),
  ('2026-11-29', 'Serpme kahvaltı: peynir çeşitleri, haşlanmış yumurta, bal, kaymak, zeytin, çay',
                 'Sebze çorbası, Konya etli ekmek, ayran, sütlaç'),
  -- 2. hafta
  ('2026-11-30', 'Haşlanmış yumurta, kaşar peyniri, siyah zeytin, fındık ezmesi, çay',
                 'Ezogelin çorbası, orman kebabı, pirinç pilavı, mevsim salata'),
  ('2026-12-01', 'Menemen, beyaz peynir, yeşil zeytin, çilek reçeli, çay',
                 'Şehriye çorbası, karnıyarık, pirinç pilavı, cacık'),
  ('2026-12-02', 'Pişi, beyaz peynir, siyah zeytin, bal, çay',
                 'Mercimek çorbası, Konya tiridi, çoban salata, irmik helvası'),
  ('2026-12-03', 'Haşlanmış yumurta, üçgen peynir, domates-salatalık, tahin-pekmez, çay',
                 'Yayla çorbası, kıymalı ıspanak, bulgur pilavı, yoğurt, revani'),
  ('2026-12-04', 'Sigara böreği, beyaz peynir, siyah zeytin, domates-salatalık, çay',
                 'Tarhana çorbası, tavuk şiş, bulgur pilavı, ayran'),
  ('2026-12-05', 'Omlet, kaşar peyniri, yeşil zeytin, kayısı reçeli, çay',
                 'Domates çorbası, mantı, mevsim salata, mandalina'),
  ('2026-12-06', 'Serpme kahvaltı: peynir çeşitleri, sucuklu yumurta, bal, kaymak, zeytin, çay',
                 'Sebze çorbası, Konya fırın kebabı, pirinç pilavı, ayran, sütlaç')
on conflict (day) do update set breakfast = excluded.breakfast, dinner = excluded.dinner;
