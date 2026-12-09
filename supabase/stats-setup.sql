-- LEGENDA: website analytics setup (additive, safe to run repeatedly)
-- Run in Supabase Dashboard > SQL Editor. Does not drop or modify existing tables/data.
create table if not exists public.site_stats (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visitor_id uuid not null,
  session_id uuid not null,
  event_type text not null check (event_type in ('page_view','car_view')),
  page_path text not null check (char_length(page_path) between 1 and 300),
  car_slug text check (car_slug is null or char_length(car_slug) <= 120),
  referrer_domain text check (referrer_domain is null or char_length(referrer_domain) <= 120)
);
create index if not exists site_stats_created_idx on public.site_stats(created_at desc);
create index if not exists site_stats_event_created_idx on public.site_stats(event_type,created_at desc);
create index if not exists site_stats_visitor_created_idx on public.site_stats(visitor_id,created_at desc);
create index if not exists site_stats_car_created_idx on public.site_stats(car_slug,created_at desc) where event_type='car_view';
create index if not exists site_stats_session_page_idx on public.site_stats(session_id,event_type,page_path,created_at desc);

alter table public.site_stats enable row level security;
drop policy if exists "site_stats: admin reads" on public.site_stats;
create policy "site_stats: admin reads" on public.site_stats
 for select to authenticated using (public.is_admin());
revoke all on public.site_stats from anon, authenticated;
grant select on public.site_stats to authenticated;

-- Public visitors may record only via this guarded RPC; direct table writes are denied.
create or replace function public.record_site_stat(
 p_visitor_id uuid, p_session_id uuid, p_event_type text,
 p_page_path text, p_car_slug text default null, p_referrer_domain text default null
) returns boolean
language plpgsql security definer set search_path=public
as $$
declare v_now timestamptz := now();
begin
 if p_visitor_id is null or p_session_id is null
    or p_event_type not in ('page_view','car_view')
    or p_page_path is null or char_length(p_page_path) not between 1 and 300
    or (p_car_slug is not null and char_length(p_car_slug)>120)
    or (p_referrer_domain is not null and char_length(p_referrer_domain)>120)
 then return false; end if;
 -- Rate limit: maximum 40 submitted records per visitor within one minute.
 if (select count(*) from public.site_stats
     where visitor_id=p_visitor_id and created_at>v_now-interval '1 minute') >= 40
 then return false; end if;
 -- Deduplicate same session/path/event within 30 minutes (reloads don't create visits).
 if exists(select 1 from public.site_stats where session_id=p_session_id
   and event_type=p_event_type and page_path=p_page_path
   and coalesce(car_slug,'')=coalesce(p_car_slug,'')
   and created_at>v_now-interval '30 minutes') then return false; end if;
 insert into public.site_stats(visitor_id,session_id,event_type,page_path,car_slug,referrer_domain)
 values(p_visitor_id,p_session_id,p_event_type,p_page_path,
   case when p_event_type='car_view' then p_car_slug else null end,
   nullif(p_referrer_domain,''));
 return true;
end $$;
revoke all on function public.record_site_stat(uuid,uuid,text,text,text,text) from public;
grant execute on function public.record_site_stat(uuid,uuid,text,text,text,text) to anon, authenticated;

-- Aggregated dashboard and recent rows. Only an authenticated LEGENDA admin may call.
create or replace function public.stats_dashboard(p_period text default '30d')
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_since timestamptz; v_result jsonb;
begin
 if not public.is_admin() then raise exception 'admin access required'; end if;
 if p_period not in ('today','7d','30d','all') then p_period:='30d'; end if;
 v_since:=case p_period
   when 'today' then date_trunc('day',now())
   when '7d' then now()-interval '7 days'
   when '30d' then now()-interval '30 days'
   else 'epoch'::timestamptz end;
 select jsonb_build_object(
  'visits_period',(select count(*) from public.site_stats where event_type='page_view' and created_at>=v_since),
  'unique_period',(select count(distinct visitor_id) from public.site_stats where event_type='page_view' and created_at>=v_since),
  'visits_all',(select count(*) from public.site_stats where event_type='page_view'),
  'visits_today',(select count(*) from public.site_stats where event_type='page_view' and created_at>=date_trunc('day',now())),
  'visits_7d',(select count(*) from public.site_stats where event_type='page_view' and created_at>=now()-interval '7 days'),
  'visits_30d',(select count(*) from public.site_stats where event_type='page_view' and created_at>=now()-interval '30 days'),
  'car_views_period',(select count(*) from public.site_stats where event_type='car_view' and created_at>=v_since),
  'daily',(
    select coalesce(
      jsonb_agg(
        jsonb_build_object('day',d.stat_day,'views',d.views)
        order by d.stat_day
      ),
      '[]'::jsonb
    )
    from (
      select
        to_char(gs.stat_day,'YYYY-MM-DD') as stat_day,
        count(s.id) as views
      from generate_series(
        date_trunc('day',now()-interval '29 days'),
        date_trunc('day',now()),
        interval '1 day'
      ) as gs(stat_day)
      left join public.site_stats s
        on s.event_type='page_view'
        and s.created_at>=gs.stat_day
        and s.created_at<gs.stat_day+interval '1 day'
      group by gs.stat_day
    ) d
  ),
  'cars',(select coalesce(jsonb_agg(jsonb_build_object('car_slug',q.car_slug,'car_name',q.car_name,'total',q.total,'today',q.today,'days7',q.days7,'days30',q.days30) order by q.total desc),'[]'::jsonb)
    from (select s.car_slug,coalesce(c.brand||' '||c.model,s.car_slug) car_name,
       count(*) filter(where s.created_at>=v_since) total,
       count(*) filter(where s.created_at>=date_trunc('day',now())) today,
       count(*) filter(where s.created_at>=now()-interval '7 days') days7,
       count(*) filter(where s.created_at>=now()-interval '30 days') days30
      from public.site_stats s left join public.cars c on c.slug=s.car_slug or c.id::text=s.car_slug
      where s.event_type='car_view' group by s.car_slug,c.brand,c.model
      having count(*) filter(where s.created_at>=v_since)>0) q),
  'recent',(select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc),'[]'::jsonb) from
      (select created_at,event_type,page_path,car_slug,referrer_domain from public.site_stats order by created_at desc limit 200) r)
 ) into v_result;
 return v_result;
end $$;
revoke all on function public.stats_dashboard(text) from public;
grant execute on function public.stats_dashboard(text) to authenticated;
