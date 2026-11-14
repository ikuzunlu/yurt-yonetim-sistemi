-- =====================================================================
-- Demo verisi: test hesapları, 20 demo öğrencisi, 12 oda, menü, hoş geldin duyurusu.
-- schema.sql'den SONRA çalıştırılır. Tekrar çalıştırmak güvenlidir (var olanlar atlanır).
--
-- Şifreler: öğrenciler ogrenci123, görevli gorevli123, teknik personel teknik123
-- =====================================================================

-- Odalar: 1. ve 2. katta 2+2+3+3, 3. katta 4 x 3 yatak (toplam 32 yatak)
insert into public.rooms (number, floor, capacity) values
  ('101', 1, 2), ('102', 1, 2), ('103', 1, 3), ('104', 1, 3),
  ('201', 2, 2), ('202', 2, 2), ('203', 2, 3), ('204', 2, 3),
  ('301', 3, 3), ('302', 3, 3), ('303', 3, 3), ('304', 3, 3)
on conflict (number) do nothing;

-- Hesaplar (sıra önemli: öğrenciler bu sırayla odalara yerleştirilir)
do $$
declare
  u record;
begin
  for u in
    select * from (values
      (1,  'gorevli@yurt.edu.tr',        'gorevli123', 'Osman Kalkan',  'gorevli', null),
      (2,  'teknik@yurt.edu.tr',         'teknik123',  'Hasan Çelik',   'teknik',  null),
      (3,  'ogrenci@yurt.edu.tr',        'ogrenci123', 'Ahmet Yılmaz',  'ogrenci', '0555 000 00 01'),
      (4,  'ogrenci2@yurt.edu.tr',       'ogrenci123', 'Mehmet Kaya',   'ogrenci', '0555 000 00 02'),
      (5,  'ali.demir@yurt.edu.tr',      'ogrenci123', 'Ali Demir',     'ogrenci', '0555 100 10 20'),
      (6,  'emre.kaya@yurt.edu.tr',      'ogrenci123', 'Emre Kaya',     'ogrenci', '0555 100 11 21'),
      (7,  'burak.sahin@yurt.edu.tr',    'ogrenci123', 'Burak Şahin',   'ogrenci', '0555 100 12 22'),
      (8,  'can.yildiz@yurt.edu.tr',     'ogrenci123', 'Can Yıldız',    'ogrenci', '0555 100 13 23'),
      (9,  'mert.celik@yurt.edu.tr',     'ogrenci123', 'Mert Çelik',    'ogrenci', '0555 100 14 24'),
      (10, 'kerem.aydin@yurt.edu.tr',    'ogrenci123', 'Kerem Aydın',   'ogrenci', '0555 100 15 25'),
      (11, 'oguz.arslan@yurt.edu.tr',    'ogrenci123', 'Oğuz Arslan',   'ogrenci', '0555 100 16 26'),
      (12, 'yusuf.dogan@yurt.edu.tr',    'ogrenci123', 'Yusuf Doğan',   'ogrenci', '0555 100 17 27'),
      (13, 'furkan.kilic@yurt.edu.tr',   'ogrenci123', 'Furkan Kılıç',  'ogrenci', '0555 100 18 28'),
      (14, 'enes.aslan@yurt.edu.tr',     'ogrenci123', 'Enes Aslan',    'ogrenci', '0555 100 19 29'),
      (15, 'hakan.cetin@yurt.edu.tr',    'ogrenci123', 'Hakan Çetin',   'ogrenci', '0555 100 20 30'),
      (16, 'berk.koc@yurt.edu.tr',       'ogrenci123', 'Berk Koç',      'ogrenci', '0555 100 21 31'),
      (17, 'serkan.kurt@yurt.edu.tr',    'ogrenci123', 'Serkan Kurt',   'ogrenci', '0555 100 22 32'),
      (18, 'onur.ozdemir@yurt.edu.tr',   'ogrenci123', 'Onur Özdemir',  'ogrenci', '0555 100 23 33'),
      (19, 'tolga.simsek@yurt.edu.tr',   'ogrenci123', 'Tolga Şimşek',  'ogrenci', '0555 100 24 34'),
      (20, 'eren.polat@yurt.edu.tr',     'ogrenci123', 'Eren Polat',    'ogrenci', '0555 100 25 35'),
      (21, 'baris.erdogan@yurt.edu.tr',  'ogrenci123', 'Barış Erdoğan', 'ogrenci', '0555 100 26 36'),
      (22, 'umut.gunes@yurt.edu.tr',     'ogrenci123', 'Umut Güneş',    'ogrenci', '0555 100 27 37'),
      (23, 'arda.yalcin@yurt.edu.tr',    'ogrenci123', 'Arda Yalçın',   'ogrenci', '0555 100 28 38'),
      (24, 'kaan.aksoy@yurt.edu.tr',     'ogrenci123', 'Kaan Aksoy',    'ogrenci', '0555 100 29 39')
    ) as t(ord, email, password, full_name, role, phone)
    order by ord
  loop
    if not exists (select 1 from auth.users where email = u.email) then
      perform public._create_user(u.email, u.password, u.full_name, u.role, u.phone);
    end if;
  end loop;
end $$;

-- Öğrencileri sırayla ilk boş yataklara yerleştir (zaten odası olanlara dokunmaz)
do $$
declare
  v_student uuid;
  v_room uuid;
  v_bed int;
  v_order text[] := array[
    'ogrenci@yurt.edu.tr', 'ogrenci2@yurt.edu.tr', 'ali.demir@yurt.edu.tr', 'emre.kaya@yurt.edu.tr',
    'burak.sahin@yurt.edu.tr', 'can.yildiz@yurt.edu.tr', 'mert.celik@yurt.edu.tr', 'kerem.aydin@yurt.edu.tr',
    'oguz.arslan@yurt.edu.tr', 'yusuf.dogan@yurt.edu.tr', 'furkan.kilic@yurt.edu.tr', 'enes.aslan@yurt.edu.tr',
    'hakan.cetin@yurt.edu.tr', 'berk.koc@yurt.edu.tr', 'serkan.kurt@yurt.edu.tr', 'onur.ozdemir@yurt.edu.tr',
    'tolga.simsek@yurt.edu.tr', 'eren.polat@yurt.edu.tr', 'baris.erdogan@yurt.edu.tr', 'umut.gunes@yurt.edu.tr',
    'arda.yalcin@yurt.edu.tr', 'kaan.aksoy@yurt.edu.tr'];
  v_email text;
begin
  foreach v_email in array v_order loop
    v_student := null;
    v_room := null;
    select p.id into v_student from public.profiles p
    where p.email = v_email and not exists (select 1 from public.room_assignments a where a.student_id = p.id);
    continue when v_student is null;
    select r.id, g.bed into v_room, v_bed
    from public.rooms r cross join lateral generate_series(1, r.capacity) as g(bed)
    where not exists (select 1 from public.room_assignments a where a.room_id = r.id and a.bed = g.bed)
    order by r.floor, r.number, g.bed limit 1;
    exit when v_room is null;
    insert into public.room_assignments (student_id, room_id, bed) values (v_student, v_room, v_bed);
  end loop;
end $$;

-- Bu haftanın ve gelecek haftanın menüsü
insert into public.menu_days (day, breakfast, dinner)
select d::date,
  (array[
    'Haşlanmış yumurta, beyaz peynir, zeytin, domates, salatalık, çay',
    'Menemen, kaşar peyniri, bal, tereyağı, çay',
    'Patates kızartması, beyaz peynir, reçel, zeytin, çay',
    'Sucuklu yumurta, peynir, domates, çay',
    'Simit, kaşar peyniri, zeytin, tahin-pekmez, çay',
    'Omlet, beyaz peynir, domates, salatalık, çay',
    'Serpme kahvaltı: peynir çeşitleri, yumurta, bal, kaymak, çay'])[(extract(isodow from d)::int)],
  (array[
    'Mercimek çorbası, tavuk sote, pirinç pilavı, ayran',
    'Ezogelin çorbası, kuru fasulye, bulgur pilavı, turşu',
    'Domates çorbası, karnıyarık, makarna, yoğurt',
    'Yayla çorbası, etli nohut, pirinç pilavı, salata',
    'Tarhana çorbası, fırın köfte, patates püresi, cacık',
    'Mercimek çorbası, tavuk döner, bulgur pilavı, ayran',
    'Sebze çorbası, etli türlü, pirinç pilavı, sütlaç'])[(extract(isodow from d)::int)]
from generate_series(date_trunc('week', current_date), date_trunc('week', current_date) + interval '13 days', interval '1 day') as d
on conflict (day) do nothing;

insert into public.announcements (title, body, floor, urgent)
select 'Uygulamaya hoş geldiniz',
       'İzin talepleri, arıza bildirimleri ve yurt duyuruları artık bu uygulama üzerinden yürütülecektir.',
       null, false
where not exists (select 1 from public.announcements);
