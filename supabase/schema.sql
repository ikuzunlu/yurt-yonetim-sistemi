-- =====================================================================
-- Yurt Yönetim ve Öğrenci Yaşam Sistemi — Supabase (PostgreSQL) şeması
--
-- Supabase panelinde: SQL Editor → New query → bu dosyanın tamamını yapıştır → Run.
-- Dosya tekrar çalıştırılabilir (var olan tablo/politikalar korunur, fonksiyonlar güncellenir).
-- Demo verisi ayrı dosyada: supabase/seed.sql
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Tablolar
-- ---------------------------------------------------------------------

-- Kullanıcı profili; giriş bilgileri (e-posta, bcrypt şifre) auth.users'ta tutulur (NFR-04).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null check (char_length(full_name) >= 3),
  role text not null check (role in ('ogrenci', 'gorevli', 'teknik')),
  active boolean not null default true,
  phone text,
  emergency_contact text,
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  floor int not null,
  capacity int not null check (capacity > 0)
);

-- FR-06 / FR-07: bir öğrencinin tek yatağı olur, bir yatakta tek öğrenci olur.
create table if not exists public.room_assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.profiles (id) on delete cascade,
  room_id uuid not null references public.rooms (id) on delete cascade,
  bed int not null check (bed > 0),
  unique (room_id, bed)
);

create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  address text not null,
  status text not null default 'beklemede' check (status in ('beklemede', 'onaylandi', 'reddedildi')),
  reject_reason text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.profiles (id),
  check (end_date >= start_date)
);

create table if not exists public.faults (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  -- Bildirim anındaki oda; öğrenci odasızken bildirirse sonradan yerleşince doldurulur.
  room_number text,
  category text not null check (category in ('elektrik', 'su', 'isitma', 'mobilya', 'internet', 'diger')),
  description text not null check (char_length(description) >= 10),
  status text not null default 'beklemede' check (status in ('beklemede', 'islemde', 'cozuldu')),
  assignee_id uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  floor int, -- null = tüm yurt
  urgent boolean not null default false,
  author_id uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table if not exists public.menu_days (
  day date primary key,
  breakfast text not null default '',
  dinner text not null default ''
);

create index if not exists faults_room_idx on public.faults (room_number);
create index if not exists faults_assignee_idx on public.faults (assignee_id);
create index if not exists leave_student_idx on public.leave_requests (student_id);

-- Uygulama yalnızca giriş yapmış kullanıcıyla (authenticated) çalışır; anonim erişim kapalı.
-- Hangi satırın görüleceğini aşağıdaki RLS politikaları belirler.
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------
-- Yardımcı fonksiyonlar (RLS politikalarında kullanılır)
-- ---------------------------------------------------------------------

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create or replace function public.my_room_number() returns text
language sql stable security definer set search_path = public as $$
  select r.number from public.room_assignments a join public.rooms r on r.id = a.room_id
  where a.student_id = auth.uid()
$$;

create or replace function public.my_floor() returns int
language sql stable security definer set search_path = public as $$
  select r.floor from public.room_assignments a join public.rooms r on r.id = a.room_id
  where a.student_id = auth.uid()
$$;

-- Öğrencilerin başkalarının yalnızca adını görebilmesi için (NFR-07: telefon/e-posta gizli).
create or replace view public.public_profiles as
  select id, full_name, role, active from public.profiles;
revoke all on public.public_profiles from anon;
grant select on public.public_profiles to authenticated;

-- ---------------------------------------------------------------------
-- Satır düzeyi güvenlik (NFR-06: herkes yalnızca rolünün yetkili olduğu veriyi görür)
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_assignments enable row level security;
alter table public.leave_requests enable row level security;
alter table public.faults enable row level security;
alter table public.announcements enable row level security;
alter table public.menu_days enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.my_role() in ('gorevli', 'teknik'));

drop policy if exists rooms_select on public.rooms;
create policy rooms_select on public.rooms for select to authenticated using (true);
drop policy if exists rooms_write on public.rooms;
create policy rooms_write on public.rooms for all to authenticated
  using (public.my_role() = 'gorevli') with check (public.my_role() = 'gorevli');

drop policy if exists assignments_select on public.room_assignments;
create policy assignments_select on public.room_assignments for select to authenticated using (true);
drop policy if exists assignments_write on public.room_assignments;
create policy assignments_write on public.room_assignments for all to authenticated
  using (public.my_role() = 'gorevli') with check (public.my_role() = 'gorevli');

drop policy if exists leave_select on public.leave_requests;
create policy leave_select on public.leave_requests for select to authenticated
  using (student_id = auth.uid() or public.my_role() = 'gorevli');
drop policy if exists leave_insert on public.leave_requests;
create policy leave_insert on public.leave_requests for insert to authenticated
  with check (student_id = auth.uid() and public.my_role() = 'ogrenci' and status = 'beklemede');
drop policy if exists leave_update on public.leave_requests;
create policy leave_update on public.leave_requests for update to authenticated
  using (public.my_role() = 'gorevli') with check (public.my_role() = 'gorevli');

drop policy if exists faults_select on public.faults;
create policy faults_select on public.faults for select to authenticated
  using (
    student_id = auth.uid()
    or (room_number is not null and room_number = public.my_room_number())
    or assignee_id = auth.uid()
    or public.my_role() = 'gorevli'
  );
drop policy if exists faults_insert on public.faults;
create policy faults_insert on public.faults for insert to authenticated
  with check (student_id = auth.uid() and public.my_role() = 'ogrenci');
drop policy if exists faults_update on public.faults;
create policy faults_update on public.faults for update to authenticated
  using (assignee_id = auth.uid() or public.my_role() = 'gorevli')
  with check (assignee_id = auth.uid() or public.my_role() = 'gorevli');

drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements for select to authenticated
  using (floor is null or floor = public.my_floor() or public.my_role() in ('gorevli', 'teknik'));
drop policy if exists announcements_insert on public.announcements;
create policy announcements_insert on public.announcements for insert to authenticated
  with check (public.my_role() = 'gorevli' and author_id = auth.uid());

drop policy if exists menu_select on public.menu_days;
create policy menu_select on public.menu_days for select to authenticated using (true);
drop policy if exists menu_write on public.menu_days;
create policy menu_write on public.menu_days for all to authenticated
  using (public.my_role() = 'gorevli') with check (public.my_role() = 'gorevli');

-- ---------------------------------------------------------------------
-- Tetikleyiciler
-- ---------------------------------------------------------------------

-- Yeni arıza: oda bilgisini ekle ve en az açık işi olan aktif teknik personele ata (FR-18).
create or replace function public.faults_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.room_number is null then
    select r.number into new.room_number from room_assignments a join rooms r on r.id = a.room_id
    where a.student_id = new.student_id;
  end if;
  if new.assignee_id is null then
    select p.id into new.assignee_id from profiles p
    where p.role = 'teknik' and p.active
    order by (select count(*) from faults f where f.assignee_id = p.id and f.status <> 'cozuldu'), p.created_at
    limit 1;
  end if;
  new.status := 'beklemede';
  new.created_at := now();
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists faults_before_insert on public.faults;
create trigger faults_before_insert before insert on public.faults
  for each row execute function public.faults_before_insert();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists faults_touch on public.faults;
create trigger faults_touch before update on public.faults
  for each row execute function public.touch_updated_at();

-- Öğrenci bir odaya yerleşince odasızken bildirdiği arızalar o odaya bağlanır.
create or replace function public.backfill_fault_rooms() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update faults f set room_number = r.number from rooms r
  where r.id = new.room_id and f.student_id = new.student_id and f.room_number is null;
  return new;
end $$;
drop trigger if exists assignments_backfill on public.room_assignments;
create trigger assignments_backfill after insert or update on public.room_assignments
  for each row execute function public.backfill_fault_rooms();

-- ---------------------------------------------------------------------
-- Hesap yönetimi (kendi kendine kayıt kapalı; hesapları görevli açar — FR-05)
-- ---------------------------------------------------------------------

-- Dışarıya açık değildir; yalnızca aşağıdaki fonksiyonlar ve seed.sql kullanır.
create or replace function public._create_user(
  p_email text, p_password text, p_full_name text, p_role text, p_phone text default null
) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', p_full_name), now(), now(),
    '', '', '', '', '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
          'email', now(), now(), now());
  insert into public.profiles (id, email, full_name, role, phone)
  values (v_id, v_email, trim(p_full_name), p_role, nullif(trim(coalesce(p_phone, '')), ''));
  return v_id;
end $$;
revoke all on function public._create_user(text, text, text, text, text) from public, anon, authenticated;

-- FR-05: görevli yeni öğrenci hesabı açar.
create or replace function public.create_student(p_full_name text, p_email text, p_password text, p_phone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_email text := lower(trim(p_email));
begin
  if public.my_role() is distinct from 'gorevli' then raise exception 'Bu işlem için yetkiniz yok.'; end if;
  if char_length(trim(p_full_name)) < 3 then raise exception 'Ad soyad en az 3 karakter olmalı.'; end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Geçerli bir e-posta adresi girin.'; end if;
  if char_length(p_password) < 6 then raise exception 'Şifre en az 6 karakter olmalı.'; end if;
  if exists (select 1 from auth.users where email = v_email) then
    raise exception 'Bu e-posta ile kayıtlı bir hesap zaten var.';
  end if;
  return public._create_user(v_email, p_password, p_full_name, 'ogrenci', p_phone);
end $$;
revoke all on function public.create_student(text, text, text, text) from public, anon;
grant execute on function public.create_student(text, text, text, text) to authenticated;

-- FR-05: hesabı pasif/aktif yapar. Pasif hesap giriş yapamaz ve yatağı boşaltılır.
create or replace function public.set_student_active(p_student uuid, p_active boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() is distinct from 'gorevli' then raise exception 'Bu işlem için yetkiniz yok.'; end if;
  update profiles set active = p_active where id = p_student and role = 'ogrenci';
  update auth.users set banned_until = case when p_active then null else '2999-12-31'::timestamptz end
  where id = p_student;
  if not p_active then delete from room_assignments where student_id = p_student; end if;
end $$;
revoke all on function public.set_student_active(uuid, boolean) from public, anon;
grant execute on function public.set_student_active(uuid, boolean) to authenticated;

-- Yatak değiştirme: hedef boşsa taşır, doluysa iki öğrenciyi yer değiştirir (FR-07 korunur).
create or replace function public.move_student(p_student uuid, p_room uuid, p_bed int)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_mine room_assignments;
  v_other room_assignments;
  v_capacity int;
begin
  if public.my_role() is distinct from 'gorevli' then raise exception 'Bu işlem için yetkiniz yok.'; end if;
  select capacity into v_capacity from rooms where id = p_room;
  if v_capacity is null then raise exception 'Oda bulunamadı.'; end if;
  if p_bed < 1 or p_bed > v_capacity then raise exception 'Geçersiz yatak numarası.'; end if;
  select * into v_mine from room_assignments where student_id = p_student for update;
  if not found then raise exception 'Öğrencinin bir yatağı yok; önce atama yapın.'; end if;
  if v_mine.room_id = p_room and v_mine.bed = p_bed then raise exception 'Öğrenci zaten bu yatakta.'; end if;
  select * into v_other from room_assignments where room_id = p_room and bed = p_bed for update;

  delete from room_assignments where id = v_mine.id or id = v_other.id;
  insert into room_assignments (student_id, room_id, bed) values (p_student, p_room, p_bed);
  if v_other.id is not null then
    insert into room_assignments (student_id, room_id, bed) values (v_other.student_id, v_mine.room_id, v_mine.bed);
    return 'swapped';
  end if;
  return 'moved';
end $$;
revoke all on function public.move_student(uuid, uuid, int) from public, anon;
grant execute on function public.move_student(uuid, uuid, int) to authenticated;
