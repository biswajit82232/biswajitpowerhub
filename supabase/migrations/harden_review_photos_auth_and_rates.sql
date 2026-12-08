-- ============================================================================
-- Migration 35: Close anon review-photo Storage writes, admin-only analytics,
-- tighten public form / lead rate limits. Idempotent — safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. review-photos — no direct anon/auth uploads; admin manage only
--    Public review photos go through /api/review-photo (service role + IP limits).
--    Bucket stays public so CDN URLs keep working without a SELECT policy.
-- ---------------------------------------------------------------------------
drop policy if exists "Anon upload review photos" on storage.objects;
drop policy if exists "Auth upload review photos" on storage.objects;
drop policy if exists "Public read review photos" on storage.objects;
drop policy if exists "Admin read review photos" on storage.objects;
drop policy if exists "Admin upload review photos" on storage.objects;
drop policy if exists "Admin update review photos" on storage.objects;
drop policy if exists "Admin delete review photos" on storage.objects;
drop policy if exists "Auth delete review photos" on storage.objects;

-- Listing via the Storage API requires SELECT. Restrict to allowlisted admins
-- so anon cannot inventory objects. Public bucket URLs still serve bytes.
create policy "Admin read review photos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'review-photos' and public.is_admin());

create policy "Admin upload review photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'review-photos'
    and public.is_admin()
    and name ~ '^reviews/[^/]+\.(jpe?g|png|webp|gif)$'
  );

create policy "Admin update review photos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'review-photos' and public.is_admin())
  with check (
    bucket_id = 'review-photos'
    and public.is_admin()
    and name ~ '^reviews/[^/]+\.(jpe?g|png|webp|gif)$'
  );

create policy "Admin delete review photos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'review-photos' and public.is_admin());

-- ---------------------------------------------------------------------------
-- 2. get_analytics_events — allowlisted admins only (defence in depth vs open signup)
-- ---------------------------------------------------------------------------
create or replace function public.get_analytics_events(p_limit int default 8000)
returns table (
  event_type text,
  meta jsonb,
  created_at timestamptz,
  visitor_id text
)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select
    e.event_type,
    e.meta,
    e.created_at,
    e.visitor_id
  from public.lead_events e
  where e.event_type in (
    'scooter_view',
    'emi_calculator_used',
    'simulator_used',
    'test_ride_booked',
    'callback_request',
    'compare_used',
    'whatsapp_click',
    'call_click',
    'service_booked',
    'contact_form',
    'page_view'
  )
  order by e.created_at desc
  limit greatest(1, least(coalesce(p_limit, 8000), 8000));
end;
$$;

revoke all on function public.get_analytics_events(int) from public, anon;
grant execute on function public.get_analytics_events(int) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Tighter public write rate limits (forms / reviews / events)
-- ---------------------------------------------------------------------------
create or replace function public.assert_public_write_rate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  vid text;
  recent_visitor int;
  recent_global int;
  recent_hour int;
  visitor_window interval;
  global_cap int;
  hour_cap int;
  global_window interval := interval '5 minutes';
begin
  vid := nullif(trim(coalesce(to_jsonb(NEW) ->> 'visitor_id', '')), '');

  if TG_TABLE_NAME = 'lead_events' then
    visitor_window := interval '10 seconds';
    global_cap := 80;
    hour_cap := 400;
  elsif TG_TABLE_NAME = 'reviews' then
    visitor_window := interval '60 seconds';
    global_cap := 8;
    hour_cap := 40;
  else
    visitor_window := interval '5 seconds';
    global_cap := 12;
    hour_cap := 60;
  end if;

  -- Forms and lead_events must carry a visitor_id so the per-visitor cap applies.
  if TG_TABLE_NAME <> 'reviews' and vid is null then
    raise exception 'rate limited';
  end if;

  if vid is not null and TG_TABLE_NAME <> 'reviews' then
    execute format(
      'select count(*) from public.%I where visitor_id = $1 and created_at > now() - $2',
      TG_TABLE_NAME
    )
    into recent_visitor
    using vid, visitor_window;

    if TG_TABLE_NAME = 'lead_events' then
      if coalesce(recent_visitor, 0) >= 8 then
        raise exception 'rate limited';
      end if;
    elsif coalesce(recent_visitor, 0) > 0 then
      raise exception 'rate limited';
    end if;
  end if;

  execute format(
    'select count(*) from public.%I where created_at > now() - $1',
    TG_TABLE_NAME
  )
  into recent_global
  using global_window;

  if coalesce(recent_global, 0) >= global_cap then
    raise exception 'rate limited';
  end if;

  execute format(
    'select count(*) from public.%I where created_at > now() - interval ''1 hour''',
    TG_TABLE_NAME
  )
  into recent_hour;

  if coalesce(recent_hour, 0) >= hour_cap then
    raise exception 'rate limited';
  end if;

  return NEW;
end;
$$;

revoke all on function public.assert_public_write_rate() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. upsert_lead — lower new-lead flood cap
-- ---------------------------------------------------------------------------
create or replace function public.upsert_lead(
  p_visitor_id text,
  p_name text,
  p_phone text,
  p_last_source text,
  p_interested_scooter text,
  p_score int,
  p_classification text,
  p_attribution jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  new_leads_recent int;
begin
  if p_visitor_id is null or length(trim(p_visitor_id)) = 0 then
    raise exception 'visitor_id required';
  end if;

  if exists (
    select 1 from public.leads
    where visitor_id = p_visitor_id
      and updated_at > now() - interval '2 seconds'
  ) then
    return;
  end if;

  if not exists (select 1 from public.leads where visitor_id = p_visitor_id) then
    select count(*) into new_leads_recent
    from public.leads
    where created_at > now() - interval '5 minutes';
    if coalesce(new_leads_recent, 0) >= 12 then
      raise exception 'rate limited';
    end if;
  end if;

  insert into public.leads (
    visitor_id, name, phone, last_source, interested_scooter,
    score, classification, attribution, updated_at
  )
  values (
    p_visitor_id, p_name, p_phone, p_last_source, p_interested_scooter,
    coalesce(p_score, 0), coalesce(p_classification, 'cold'), p_attribution, now()
  )
  on conflict (visitor_id) do update set
    name = coalesce(excluded.name, leads.name),
    phone = coalesce(excluded.phone, leads.phone),
    last_source = excluded.last_source,
    interested_scooter = coalesce(excluded.interested_scooter, leads.interested_scooter),
    score = greatest(coalesce(leads.score, 0), coalesce(excluded.score, 0)),
    classification = case
      when leads.classification = 'hot' or excluded.classification = 'hot' then 'hot'
      when leads.classification = 'warm' or excluded.classification = 'warm' then 'warm'
      else coalesce(excluded.classification, leads.classification, 'cold')
    end,
    attribution = case
      when leads.attribution is null then excluded.attribution
      when coalesce(leads.attribution->>'channel', 'direct') = 'direct'
           and coalesce(excluded.attribution->>'channel', 'direct') is distinct from 'direct'
        then excluded.attribution
      else leads.attribution
    end,
    updated_at = now();
end;
$$;

revoke all on function public.upsert_lead(text, text, text, text, text, int, text, jsonb) from public;
grant execute on function public.upsert_lead(text, text, text, text, text, int, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Shared review-photo upload rate log (service_role / API only)
-- ---------------------------------------------------------------------------
create table if not exists public.review_photo_upload_log (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists review_photo_upload_log_ip_created_idx
  on public.review_photo_upload_log (ip_hash, created_at desc);
create index if not exists review_photo_upload_log_created_idx
  on public.review_photo_upload_log (created_at desc);

alter table public.review_photo_upload_log enable row level security;
revoke all on public.review_photo_upload_log from public, anon, authenticated;

create or replace function public.assert_review_photo_upload_rate(p_ip_hash text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_ip int;
  recent_global int;
begin
  if p_ip_hash is null or length(trim(p_ip_hash)) < 16 then
    raise exception 'rate limited';
  end if;

  -- Serialize count+insert so concurrent RPCs cannot all pass under the cap.
  -- Fixed key for global quota; hash of ip for per-IP (always take global first).
  perform pg_advisory_xact_lock(872014351);
  perform pg_advisory_xact_lock(hashtext(trim(p_ip_hash)));

  select count(*) into recent_ip
  from public.review_photo_upload_log
  where ip_hash = trim(p_ip_hash)
    and created_at > now() - interval '10 minutes';
  if coalesce(recent_ip, 0) >= 4 then
    raise exception 'rate limited';
  end if;

  select count(*) into recent_global
  from public.review_photo_upload_log
  where created_at > now() - interval '10 minutes';
  if coalesce(recent_global, 0) >= 24 then
    raise exception 'rate limited';
  end if;

  insert into public.review_photo_upload_log (ip_hash) values (trim(p_ip_hash));

  delete from public.review_photo_upload_log
  where created_at < now() - interval '1 day';
end;
$$;

revoke all on function public.assert_review_photo_upload_rate(text) from public, anon, authenticated;
grant execute on function public.assert_review_photo_upload_rate(text) to service_role;

insert into public.schema_migrations (filename)
values ('harden_review_photos_auth_and_rates.sql')
on conflict do nothing;
