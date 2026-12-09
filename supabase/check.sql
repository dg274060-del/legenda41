-- Только ЧТЕНИЕ: ничего не меняет и не удаляет. Supabase → SQL Editor → вставить → Run.
-- 1) Таблица заявок и количество заявок
select count(*) as заявок_в_базе from public.leads;
-- 2) RLS включён? (rowsecurity должен быть true)
select tablename, rowsecurity from pg_tables where schemaname='public' and tablename in ('leads','admins');
-- 3) Какие политики действуют на заявки и фото
select tablename, policyname, cmd, roles from pg_policies
where (schemaname='public' and tablename='leads') or (schemaname='storage' and tablename='objects')
order by tablename, policyname;
-- 4) Хранилище фото (public должно быть false)
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id='lead-photos';
-- 5) Кто администратор (должен быть ваш email)
select email from public.admins;
-- 6) Realtime включён для заявок? (должна быть строка leads)
select tablename from pg_publication_tables where pubname='supabase_realtime' and tablename='leads';

-- 7) Автомобили (после запуска cars-setup.sql)
select count(*) as автомобилей_в_таблице from public.cars;
select id, public, file_size_limit from storage.buckets where id='car-photos';
select policyname, cmd from pg_policies where schemaname='public' and tablename='cars';
