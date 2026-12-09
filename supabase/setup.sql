-- ============================================================
--  LEGENDA — настройка Supabase (запустить ОДИН раз)
--  Supabase → SQL Editor → New query → вставить весь файл → Run
--  ПЕРЕД ЗАПУСКОМ замените ВАШ_EMAIL@example.com на email админа
--  (тот же, под которым вы создадите пользователя в Authentication → Users)
-- ============================================================

-- 1. Администраторы (кто имеет право видеть заявки) ----------------
create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security;   -- без политик: через API таблица недоступна никому
insert into public.admins (email) values (lower('ВАШ_EMAIL@example.com')) on conflict do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 2. Таблица заявок ------------------------------------------------
create table if not exists public.leads (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  brand       text   not null check (char_length(brand) between 1 and 60),
  model       text   not null check (char_length(model) between 1 and 60),
  year        int    check (year between 1950 and 2100),
  mileage     int    check (mileage >= 0 and mileage < 5000000),
  price       bigint check (price >= 0),
  phone       text   not null check (char_length(phone) between 6 and 30),
  photos      text[] not null default '{}' check (cardinality(photos) <= 10),
  status      text   not null default 'Новая'
              check (status in ('Новая','На рассмотрении','Договорились','Отказ')),
  note        text   not null default '' check (char_length(note) <= 2000)
);
create index if not exists leads_created_idx on public.leads (created_at desc);

alter table public.leads enable row level security;

drop policy if exists "leads: посетители могут отправлять" on public.leads;
drop policy if exists "leads: админ читает"                on public.leads;
drop policy if exists "leads: админ меняет"                on public.leads;
drop policy if exists "leads: админ удаляет"               on public.leads;

-- Посетитель может ТОЛЬКО добавить новую заявку (читать, менять, удалять — нельзя)
create policy "leads: посетители могут отправлять" on public.leads
  for insert to anon, authenticated
  with check (status = 'Новая' and note = '');

create policy "leads: админ читает"  on public.leads for select to authenticated using (public.is_admin());
create policy "leads: админ меняет"  on public.leads for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "leads: админ удаляет" on public.leads for delete to authenticated using (public.is_admin());

revoke all on public.leads from anon, authenticated;
grant insert on public.leads to anon;
grant select, insert, update, delete on public.leads to authenticated;

-- 3. Мгновенные уведомления в админке (Realtime) --------------------
do $$ begin
  alter publication supabase_realtime add table public.leads;
exception when duplicate_object then null; end $$;

-- 4. Хранилище фотографий (закрытое) -------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lead-photos', 'lead-photos', false, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 10485760,
      allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "lead-photos: посетители загружают" on storage.objects;
drop policy if exists "lead-photos: админ смотрит"        on storage.objects;
drop policy if exists "lead-photos: админ удаляет"        on storage.objects;

-- Посетитель может только ЗАГРУЗИТЬ фото (смотреть и удалять — нельзя)
create policy "lead-photos: посетители загружают" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'lead-photos');
create policy "lead-photos: админ смотрит" on storage.objects
  for select to authenticated using (bucket_id = 'lead-photos' and public.is_admin());
create policy "lead-photos: админ удаляет" on storage.objects
  for delete to authenticated using (bucket_id = 'lead-photos' and public.is_admin());
