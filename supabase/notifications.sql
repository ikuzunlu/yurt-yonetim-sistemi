-- =====================================================================
-- Bildirimler (FR-13, FR-20, FR-23) — schema.sql'den SONRA çalıştırılır. Tekrar çalıştırılabilir.
--
-- Akış: bir olay olduğunda (izin sonuçlandı, duyuru yayınlandı, arıza durumu değişti) veritabanı
-- tetikleyicisi ilgili kullanıcılar için notifications tablosuna satır yazar.
--   1) Uygulama açıksa Supabase Realtime ile zil sayısı anında güncellenir.
--   2) Aynı anda pg_net ile Expo'nun push servisine istek atılır; telefon kapalı/arka plandaysa
--      bildirim çubuğunda görünür. Ayrı bir sunucu gerekmez.
-- =====================================================================

create extension if not exists pg_net with schema extensions;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('izin', 'duyuru', 'ariza')),
  title text not null,
  body text not null,
  -- Bildirime dokununca açılacak ekran için ilgili kaydın id'si
  ref_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- Kullanıcının telefonlarının Expo push token'ları (bir kullanıcının birden çok cihazı olabilir).
create table if not exists public.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.notifications, public.push_tokens to authenticated;
revoke all on public.notifications, public.push_tokens from anon;

alter table public.notifications enable row level security;
alter table public.push_tokens enable row level security;

-- Herkes yalnızca kendi bildirimlerini görür ve okundu işaretleyebilir.
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Token'lar yalnızca sahibine aittir.
drop policy if exists push_tokens_all on public.push_tokens;
create policy push_tokens_all on public.push_tokens for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Uygulama açıkken anlık güncelleme için Realtime yayınına ekle.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Push gönderimi: yeni bildirim satırı -> kullanıcının cihazlarına Expo push
-- ---------------------------------------------------------------------
create or replace function public.send_push() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_messages jsonb;
begin
  select jsonb_agg(jsonb_build_object(
           'to', t.token,
           'title', new.title,
           'body', new.body,
           'sound', 'default',
           'data', jsonb_build_object('kind', new.kind, 'refId', new.ref_id, 'notificationId', new.id)))
    into v_messages
  from push_tokens t where t.user_id = new.user_id;

  if v_messages is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_messages,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
    );
  end if;
  return new;
end $$;
drop trigger if exists notifications_send_push on public.notifications;
create trigger notifications_send_push after insert on public.notifications
  for each row execute function public.send_push();

-- ---------------------------------------------------------------------
-- FR-13: izin talebi sonuçlanınca öğrenciye bildirim
-- ---------------------------------------------------------------------
create or replace function public.notify_leave_decided() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.status = 'beklemede' and new.status <> 'beklemede' then
    insert into notifications (user_id, kind, title, body, ref_id) values (
      new.student_id, 'izin',
      case when new.status = 'onaylandi' then 'İzin talebin onaylandı ✅' else 'İzin talebin reddedildi ❌' end,
      to_char(new.start_date, 'DD.MM.YYYY') || ' – ' || to_char(new.end_date, 'DD.MM.YYYY')
        || case when new.status = 'reddedildi' and new.reject_reason is not null
                then ' · Gerekçe: ' || new.reject_reason else '' end,
      new.id);
  end if;
  return new;
end $$;
drop trigger if exists leave_notify on public.leave_requests;
create trigger leave_notify after update on public.leave_requests
  for each row execute function public.notify_leave_decided();

-- ---------------------------------------------------------------------
-- FR-23 / FR-25: yeni duyuru hedef öğrencilere (tüm yurt ya da o kattakiler)
-- ---------------------------------------------------------------------
create or replace function public.notify_announcement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, kind, title, body, ref_id)
  select p.id, 'duyuru',
         case when new.urgent then '🚨 ACİL: ' else '📣 ' end || new.title,
         left(new.body, 180),
         new.id
  from profiles p
  where p.role = 'ogrenci' and p.active
    and (new.floor is null or exists (
      select 1 from room_assignments a join rooms r on r.id = a.room_id
      where a.student_id = p.id and r.floor = new.floor));
  return new;
end $$;
drop trigger if exists announcement_notify on public.announcements;
create trigger announcement_notify after insert on public.announcements
  for each row execute function public.notify_announcement();

-- ---------------------------------------------------------------------
-- FR-20: arıza durumu değişince bildiren öğrenciye bildirim
-- ---------------------------------------------------------------------
create or replace function public.notify_fault_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into notifications (user_id, kind, title, body, ref_id) values (
      new.student_id, 'ariza',
      case new.status
        when 'islemde' then 'Arızan işleme alındı 🔧'
        when 'cozuldu' then 'Arızan çözüldü ✅'
        else 'Arızan tekrar beklemeye alındı' end,
      left(new.description, 120),
      new.id);
  end if;
  return new;
end $$;
drop trigger if exists fault_notify on public.faults;
create trigger fault_notify after update on public.faults
  for each row execute function public.notify_fault_status();
