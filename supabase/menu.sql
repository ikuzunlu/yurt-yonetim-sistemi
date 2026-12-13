-- =====================================================================
-- Yemek menüleri, KYK yurt düzeninde: kahvaltı + akşam yemeği.
-- Çorum Kerebi Gazi KYK Erkek Öğrenci Yurdu için hazırlanmıştır. Yurdun resmî listesi internette
-- yayınlanmıyor (yemekhane panosuna asılıyor); bu yüzden KYK menülerindeki tipik düzen esas alınmış,
-- aralara yöresel yemekler eklenmiştir. 23 Kasım – 6 Aralık ve 13 – 27 Aralık 2026.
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

-- 13 – 27 Aralık 2026 (Çorum mutfağından: İskilip dolması, hingel, oğmaç çorbası, keşkek, banduma)
insert into public.menu_days (day, breakfast, dinner) values
  ('2026-12-13', 'Serpme kahvaltı: peynir çeşitleri, haşlanmış yumurta, bal, kaymak, zeytin, çay',
                 'Sebze çorbası, İskilip dolması, cacık, sütlaç'),
  -- 1. hafta
  ('2026-12-14', 'Haşlanmış yumurta, beyaz peynir, siyah zeytin, domates-salatalık, bal, çay',
                 'Mercimek çorbası, tavuk sote, pirinç pilavı, ayran'),
  ('2026-12-15', 'Menemen, kaşar peyniri, yeşil zeytin, kayısı reçeli, çay',
                 'Oğmaç çorbası, kuru fasulye, bulgur pilavı, turşu'),
  ('2026-12-16', 'Patates kızartması, beyaz peynir, siyah zeytin, tahin-pekmez, çay',
                 'Ezogelin çorbası, fırın köfte, patates püresi, mevsim salata'),
  ('2026-12-17', 'Sucuklu yumurta, üçgen peynir, domates-salatalık, çay',
                 'Yayla çorbası, Çorum hingeli, yoğurt, mandalina'),
  ('2026-12-18', 'Haşlanmış yumurta, krem peynir, zeytin ezmesi, bal-tereyağı, çay',
                 'Tarhana çorbası, etli nohut, pirinç pilavı, ayran'),
  ('2026-12-19', 'Omlet, beyaz peynir, siyah zeytin, domates-salatalık, çay',
                 'Domates çorbası, tavuk döner, bulgur pilavı, şekerpare'),
  ('2026-12-20', 'Serpme kahvaltı: peynir çeşitleri, sucuklu yumurta, bal, kaymak, zeytin, çay',
                 'Sebze çorbası, Çorum keşkeği, cacık, banduma'),
  -- 2. hafta
  ('2026-12-21', 'Haşlanmış yumurta, kaşar peyniri, siyah zeytin, fındık ezmesi, çay',
                 'Mercimek çorbası, orman kebabı, pirinç pilavı, mevsim salata'),
  ('2026-12-22', 'Menemen, beyaz peynir, yeşil zeytin, vişne reçeli, çay',
                 'Şehriye çorbası, karnıyarık, pirinç pilavı, cacık'),
  ('2026-12-23', 'Pişi, beyaz peynir, siyah zeytin, bal, çay',
                 'Oğmaç çorbası, etli türlü, bulgur pilavı, irmik helvası'),
  ('2026-12-24', 'Haşlanmış yumurta, üçgen peynir, domates-salatalık, tahin-pekmez, çay',
                 'Yayla çorbası, kıymalı ıspanak, makarna, yoğurt'),
  ('2026-12-25', 'Sigara böreği, beyaz peynir, siyah zeytin, domates-salatalık, çay',
                 'Tarhana çorbası, tavuk şiş, bulgur pilavı, ayran, revani'),
  ('2026-12-26', 'Omlet, kaşar peyniri, yeşil zeytin, çilek reçeli, çay',
                 'Domates çorbası, Çorum hingeli, mevsim salata, portakal'),
  ('2026-12-27', 'Serpme kahvaltı: peynir çeşitleri, haşlanmış yumurta, bal, kaymak, zeytin, çay',
                 'Ezogelin çorbası, İskilip dolması, cacık, sütlaç')
on conflict (day) do update set breakfast = excluded.breakfast, dinner = excluded.dinner;
