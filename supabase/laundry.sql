-- =====================================================================
-- Öğrenci yaşamı: QR ile çamaşırhane (FR-28..FR-33) ve etüt salonu (FR-34, FR-35)
-- schema.sql ve notifications.sql'den SONRA çalıştırılır. Tekrar çalıştırılabilir.
--
-- Makinelerin ve her kattaki etüt salonunun üzerinde birer QR kod vardır (ör. "YURT-CAMASIR-1", "YURT-ETUT-2").
-- Öğrenci uygulamadan bu kodu okutur; işlem veritabanındaki fonksiyonlarda yapılır.
-- Rezervasyon saatinden 15 dk içinde QR ile başlatılmayan rezervasyon her dakika çalışan
-- zamanlayıcıyla (pg_cron) iptal edilir; 10 dk kala öğrenciye hatırlatma bildirimi gider.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tablolar
-- ---------------------------------------------------------------------
create table if not exists public.laundry_machines (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,        -- makinenin üzerindeki QR kodun içeriği
  sort int not null default 0,
  active boolean not null default true
);

-- Rezervasyonlar 1 saatlik dilimler hâlindedir.
create table if not exists public.laundry_reservations (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.laundry_machines (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  slot_start timestamptz not null,
  slot_end timestamptz not null,
  status text not null default 'rezerve' check (status in ('rezerve', 'kullanimda', 'bitti', 'iptal')),
  started_at timestamptz,
  finished_at timestamptz,
  reminded boolean not null default false,
  created_at timestamptz not null default now()
);
-- Aynı makinenin aynı saatine ikinci aktif rezervasyon olamaz (FR-29: dolu saat seçilemez).
create unique index if not exists laundry_slot_unique on public.laundry_reservations (machine_id, slot_start)
  where status in ('rezerve', 'kullanimda');
-- Bir öğrencinin aynı anda tek aktif rezervasyonu/kullanımı olur.
create unique index if not exists laundry_one_active on public.laundry_reservations (student_id)
  where status in ('rezerve', 'kullanimda');

-- Her katta bir etüt salonu (id = kat numarası).
create table if not exists public.study_room (
  id int primary key,
  name text not null,
  code text not null unique,
  floor int,
  capacity int not null check (capacity > 0)
);
-- Önceki sürümde tek salon vardı (id = 1 kısıtı); kat sütunu eklenir, kısıt kaldırılır.
alter table public.study_room drop constraint if exists study_room_id_check;
alter table public.study_room alter column id drop default;
alter table public.study_room add column if not exists floor int;

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  room_id int references public.study_room (id) on delete cascade,
  entered_at timestamptz not null default now(),
  left_at timestamptz
);
alter table public.study_sessions add column if not exists room_id int references public.study_room (id) on delete cascade;
-- Bir öğrenci aynı anda yalnızca bir salonda olabilir.
create unique index if not exists study_one_open on public.study_sessions (student_id) where left_at is null;

grant select, insert, update, delete on public.laundry_machines, public.laundry_reservations,
  public.study_room, public.study_sessions to authenticated;
revoke all on public.laundry_machines, public.laundry_reservations, public.study_room, public.study_sessions from anon;

alter table public.laundry_machines enable row level security;
alter table public.laundry_reservations enable row level security;
alter table public.study_room enable row level security;
alter table public.study_sessions enable row level security;

-- Herkes makineleri ve doluluğu görebilir; değişiklikler yalnızca aşağıdaki fonksiyonlarla yapılır.
drop policy if exists machines_select on public.laundry_machines;
create policy machines_select on public.laundry_machines for select to authenticated using (true);
drop policy if exists machines_write on public.laundry_machines;
create policy machines_write on public.laundry_machines for all to authenticated
  using (public.my_role() = 'gorevli') with check (public.my_role() = 'gorevli');

drop policy if exists reservations_select on public.laundry_reservations;
create policy reservations_select on public.laundry_reservations for select to authenticated using (true);

drop policy if exists study_room_select on public.study_room;
create policy study_room_select on public.study_room for select to authenticated using (true);
drop policy if exists study_room_write on public.study_room;
create policy study_room_write on public.study_room for all to authenticated
  using (public.my_role() = 'gorevli') with check (public.my_role() = 'gorevli');

drop policy if exists study_sessions_select on public.study_sessions;
create policy study_sessions_select on public.study_sessions for select to authenticated
  using (student_id = auth.uid() or public.my_role() = 'gorevli');

-- Bildirim türlerine çamaşırhane eklenir (FR-32 hatırlatma).
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('izin', 'duyuru', 'ariza', 'camasir'));

-- ---------------------------------------------------------------------
-- Zamanlayıcı işi: süresi dolanları kapat, hatırlatma gönder (her dakika)
-- ---------------------------------------------------------------------
create or replace function public.laundry_tick() returns void
language plpgsql security definer set search_path = public as $$
begin
  -- FR-33: saatinden 15 dk sonra hâlâ QR ile başlatılmamış rezervasyon iptal edilir.
  update laundry_reservations set status = 'iptal'
  where status = 'rezerve' and now() > slot_start + interval '15 minutes';

  -- Bitirmeyi unutanlar: dilim bitiminden 30 dk sonra makine otomatik boşa çıkar.
  update laundry_reservations set status = 'bitti', finished_at = now()
  where status = 'kullanimda' and now() > slot_end + interval '30 minutes';

  -- Etüt salonunda çıkış okutmayı unutanlar 12 saat sonra çıkmış sayılır.
  update study_sessions set left_at = now()
  where left_at is null and now() > entered_at + interval '12 hours';

  -- FR-32: rezervasyona 10 dk kala hatırlatma.
  with due as (
    update laundry_reservations r set reminded = true
    where r.status = 'rezerve' and not r.reminded
      and r.slot_start between now() and now() + interval '10 minutes'
    returning r.id, r.student_id, r.machine_id, r.slot_start
  )
  insert into notifications (user_id, kind, title, body, ref_id)
  select d.student_id, 'camasir', 'Çamaşır sıran yaklaşıyor 🧺',
         m.name || ' · ' || to_char(d.slot_start at time zone 'Europe/Istanbul', 'HH24:MI')
           || '. Makineye gidince QR kodu okut; 15 dk içinde başlatılmazsa iptal olur.',
         d.id
  from due d join laundry_machines m on m.id = d.machine_id;
end $$;
revoke all on function public.laundry_tick() from public, anon, authenticated;

-- pg_cron ile her dakika çalıştır (Supabase'de pg_cron eklentisi hazırdır).
create extension if not exists pg_cron;
do $$
begin
  if exists (select 1 from cron.job where jobname = 'laundry-tick') then
    perform cron.unschedule('laundry-tick');
  end if;
  perform cron.schedule('laundry-tick', '* * * * *', 'select public.laundry_tick()');
end $$;

-- ---------------------------------------------------------------------
-- Öğrenci işlemleri (FR-29..FR-31)
-- ---------------------------------------------------------------------

-- FR-29: boş bir makine için 1 saatlik dilim rezerve et.
create or replace function public.laundry_reserve(p_machine uuid, p_slot_start timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if public.my_role() is distinct from 'ogrenci' then raise exception 'Rezervasyonu yalnızca öğrenciler yapabilir.'; end if;
  perform public.laundry_tick();
  if p_slot_start <> date_trunc('hour', p_slot_start) then raise exception 'Geçersiz saat dilimi.'; end if;
  if p_slot_start < date_trunc('hour', now()) or now() > p_slot_start + interval '10 minutes' then
    raise exception 'Bu saat geçti, sonraki bir saati seç.';
  end if;
  if p_slot_start > now() + interval '2 days' then raise exception 'En fazla 2 gün sonrası için rezervasyon yapılabilir.'; end if;
  if not exists (select 1 from laundry_machines where id = p_machine and active) then raise exception 'Makine bulunamadı.'; end if;
  if exists (select 1 from laundry_reservations where student_id = auth.uid() and status in ('rezerve', 'kullanimda')) then
    raise exception 'Zaten aktif bir rezervasyonun var. Önce onu bitir ya da iptal et.';
  end if;
  if exists (select 1 from laundry_reservations where machine_id = p_machine and slot_start = p_slot_start
             and status in ('rezerve', 'kullanimda')) then
    raise exception 'Bu saat dolu, başka bir saat seç.';
  end if;
  insert into laundry_reservations (machine_id, student_id, slot_start, slot_end)
  values (p_machine, auth.uid(), p_slot_start, p_slot_start + interval '1 hour')
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.laundry_cancel(p_reservation uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update laundry_reservations set status = 'iptal'
  where id = p_reservation and student_id = auth.uid() and status = 'rezerve';
  if not found then raise exception 'İptal edilecek rezervasyon bulunamadı.'; end if;
end $$;

-- FR-31: kullanımı bitir, makineyi boşa çıkar.
create or replace function public.laundry_finish(p_reservation uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update laundry_reservations set status = 'bitti', finished_at = now()
  where id = p_reservation and student_id = auth.uid() and status = 'kullanimda';
  if not found then raise exception 'Devam eden bir kullanım bulunamadı.'; end if;
end $$;

-- FR-30: makinedeki QR okutulunca:
--   * öğrencinin bu makinede yakın zamanlı rezervasyonu varsa kullanımı başlatır,
--   * zaten bu makineyi kullanıyorsa bitirir,
--   * rezervasyonu yoksa ve makine şu an boşsa hemen kullanımı başlatır.
-- p_force (deneme/sunum için): rezervasyon saatinden 10 dk'dan daha erken okutulsa da başlatır.
-- Erken okutma hatası ayrı bir kodla (P0010) döner; uygulama bu durumda "Yine de devam et" gösterir.
drop function if exists public.laundry_scan(text);
create or replace function public.laundry_scan(p_code text, p_force boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_machine laundry_machines;
  v_res laundry_reservations;
  v_now_slot timestamptz := date_trunc('hour', now());
begin
  if public.my_role() is distinct from 'ogrenci' then raise exception 'QR ile kullanım yalnızca öğrenciler içindir.'; end if;
  perform public.laundry_tick();
  select * into v_machine from laundry_machines where code = upper(trim(p_code)) and active;
  if not found then raise exception 'Bu QR kod bir çamaşır makinesine ait değil.'; end if;

  select * into v_res from laundry_reservations
  where student_id = auth.uid() and status in ('rezerve', 'kullanimda');

  if found and v_res.machine_id = v_machine.id and v_res.status = 'kullanimda' then
    update laundry_reservations set status = 'bitti', finished_at = now() where id = v_res.id;
    return 'bitti';
  end if;

  if found and v_res.machine_id = v_machine.id and v_res.status = 'rezerve' then
    if not p_force and now() < v_res.slot_start - interval '10 minutes' then
      raise exception 'Rezervasyonun % saatinde. Saatinden en fazla 10 dk önce başlatabilirsin.',
        to_char(v_res.slot_start at time zone 'Europe/Istanbul', 'HH24:MI')
        using errcode = 'P0010';
    end if;
    -- Önceki dilimde makine hâlâ kullanılıyorsa bekle.
    if exists (select 1 from laundry_reservations where machine_id = v_machine.id and status = 'kullanimda') then
      raise exception '% şu an başka biri tarafından kullanılıyor, birazdan tekrar dene.', v_machine.name;
    end if;
    update laundry_reservations set status = 'kullanimda', started_at = now() where id = v_res.id;
    return 'basladi';
  end if;

  if found then
    raise exception 'Başka bir makinede aktif rezervasyonun var. Önce onu bitir ya da iptal et.';
  end if;

  -- Rezervasyon yok: makine şu an boşsa doğrudan başlat.
  if exists (select 1 from laundry_reservations where machine_id = v_machine.id and status = 'kullanimda') then
    raise exception '% şu an kullanımda.', v_machine.name;
  end if;
  if exists (select 1 from laundry_reservations where machine_id = v_machine.id and status = 'rezerve'
             and slot_start <= now() + interval '10 minutes' and slot_start >= v_now_slot) then
    raise exception '% bu saat için başkasına rezerve edilmiş.', v_machine.name;
  end if;
  insert into laundry_reservations (machine_id, student_id, slot_start, slot_end, status, started_at)
  values (v_machine.id, auth.uid(), now(), now() + interval '1 hour', 'kullanimda', now());
  return 'basladi';
end $$;

-- ---------------------------------------------------------------------
-- Etüt salonu (FR-34, FR-35)
-- ---------------------------------------------------------------------

-- QR okutunca: o salondaysa çıkış; değilse giriş (başka bir salondaysa oradan otomatik çıkılır).
create or replace function public.study_scan(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_room study_room;
  v_inside int;
begin
  if public.my_role() is distinct from 'ogrenci' then raise exception 'Etüt girişi yalnızca öğrenciler içindir.'; end if;
  select * into v_room from study_room where code = upper(trim(p_code));
  if not found then raise exception 'Bu QR kod bir etüt salonuna ait değil.'; end if;

  update study_sessions set left_at = now()
  where student_id = auth.uid() and left_at is null and room_id = v_room.id;
  if found then return 'cikis'; end if;

  -- Başka bir salonda açık oturumu varsa kapat (öğrenci salon değiştirdi).
  update study_sessions set left_at = now() where student_id = auth.uid() and left_at is null;

  select count(*) into v_inside from study_sessions where left_at is null and room_id = v_room.id;
  if v_inside >= v_room.capacity then raise exception '% şu an tamamen dolu.', v_room.name; end if;
  insert into study_sessions (student_id, room_id) values (auth.uid(), v_room.id);
  return 'giris';
end $$;

-- FR-35: her salonun anlık doluluğu (öğrenciler başkalarının oturumlarını göremediği için sayıyı bu fonksiyon verir).
drop function if exists public.study_occupancy();
create or replace function public.study_occupancy()
returns table (room_id int, room_name text, floor int, inside int, capacity int, me_inside boolean)
language sql stable security definer set search_path = public as $$
  select r.id, r.name, r.floor,
         (select count(*)::int from study_sessions s where s.left_at is null and s.room_id = r.id),
         r.capacity,
         exists (select 1 from study_sessions s where s.student_id = auth.uid() and s.left_at is null and s.room_id = r.id)
  from study_room r
  order by r.floor
$$;

revoke all on function public.laundry_reserve(uuid, timestamptz), public.laundry_cancel(uuid),
  public.laundry_finish(uuid), public.laundry_scan(text, boolean), public.study_scan(text), public.study_occupancy() from public, anon;
grant execute on function public.laundry_reserve(uuid, timestamptz), public.laundry_cancel(uuid),
  public.laundry_finish(uuid), public.laundry_scan(text, boolean), public.study_scan(text), public.study_occupancy() to authenticated;

-- ---------------------------------------------------------------------
-- Demo verisi: 4 makine ve etüt salonu
-- ---------------------------------------------------------------------
insert into public.laundry_machines (name, code, sort) values
  ('Makine 1', 'YURT-CAMASIR-1', 1), ('Makine 2', 'YURT-CAMASIR-2', 2),
  ('Makine 3', 'YURT-CAMASIR-3', 3), ('Makine 4', 'YURT-CAMASIR-4', 4)
on conflict (name) do nothing;

-- Her katta bir etüt salonu (odaların katlarıyla aynı: 1, 2, 3).
insert into public.study_room (id, name, code, floor, capacity) values
  (1, '1. Kat Etüt Salonu', 'YURT-ETUT-1', 1, 20),
  (2, '2. Kat Etüt Salonu', 'YURT-ETUT-2', 2, 20),
  (3, '3. Kat Etüt Salonu', 'YURT-ETUT-3', 3, 20)
on conflict (id) do update set name = excluded.name, code = excluded.code, floor = excluded.floor, capacity = excluded.capacity;
update public.study_sessions set room_id = 1 where room_id is null;
