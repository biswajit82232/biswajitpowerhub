-- Add an isolated, initially empty Models/Batteries draft catalog.
-- This migration does not import, modify, or delete scooters, site_settings,
-- universal battery packs, inventory photos, or any other live catalog data.

create table if not exists public.catalog_admin_drafts (
  id smallint primary key default 1 check (id = 1),
  revision bigint not null default 0,
  payload jsonb not null default '{"models":[],"batteries":[]}'::jsonb
    check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

insert into public.catalog_admin_drafts (id)
values (1)
on conflict (id) do nothing;

alter table public.catalog_admin_drafts enable row level security;
revoke all on public.catalog_admin_drafts from public, anon, authenticated;
grant select on public.catalog_admin_drafts to authenticated;
drop policy if exists "admin read catalog draft" on public.catalog_admin_drafts;
create policy "admin read catalog draft"
  on public.catalog_admin_drafts for select to authenticated
  using (public.is_admin());

create table if not exists public.catalog_publications (
  id uuid primary key default gen_random_uuid(),
  version bigint generated always as identity unique,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  parent_publication_id uuid references public.catalog_publications(id),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create unique index if not exists catalog_publications_one_active
  on public.catalog_publications (is_active) where is_active;

alter table public.catalog_publications enable row level security;
revoke all on public.catalog_publications from public, anon, authenticated;
grant select on public.catalog_publications to anon, authenticated;
drop policy if exists "public read active catalog publication" on public.catalog_publications;
create policy "public read active catalog publication"
  on public.catalog_publications for select to anon, authenticated
  using (is_active);
drop policy if exists "admin read catalog publication history" on public.catalog_publications;
create policy "admin read catalog publication history"
  on public.catalog_publications for select to authenticated
  using (public.is_admin());

create or replace function public.catalog_payload_is_valid(p_payload jsonb, p_for_publish boolean default false)
returns boolean
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_model jsonb;
  v_battery jsonb;
  v_battery_ids text[];
  v_seen_ids text[] := array[]::text[];
  v_id text;
  v_price numeric;
  v_models jsonb;
  v_batteries jsonb;
begin
  if coalesce(jsonb_typeof(p_payload), '') <> 'object'
     or coalesce(jsonb_typeof(p_payload->'models'), '') <> 'array'
     or coalesce(jsonb_typeof(p_payload->'batteries'), '') <> 'array' then
    return false;
  end if;
  v_models := p_payload->'models';
  v_batteries := p_payload->'batteries';
  if jsonb_array_length(v_models) > 250 or jsonb_array_length(v_batteries) > 100 then
    return false;
  end if;
  if p_for_publish and (jsonb_array_length(v_models) = 0 or jsonb_array_length(v_batteries) = 0) then
    return false;
  end if;

  for v_battery in select value from jsonb_array_elements(v_batteries) loop
    v_id := lower(coalesce(v_battery->>'id', ''));
    if v_id !~ '^([a-z0-9]+-)*[a-z0-9]+$'
       or length(v_id) > 80
       or length(trim(coalesce(v_battery->>'name', ''))) = 0
       or coalesce(v_battery->>'stockStatus', '') not in ('in_stock', 'low_stock', 'out_of_stock')
       or coalesce(v_battery->>'price', '') !~ '^[0-9]+$'
       or coalesce(jsonb_typeof(coalesce(v_battery->'specs', '{}'::jsonb)), '') <> 'object' then
      return false;
    end if;
    v_price := (v_battery->>'price')::numeric;
    if v_price <= 0 or v_price > 10000000 or v_id = any(v_seen_ids)
       or (coalesce(v_battery->'specs'->>'voltage', '') <> '' and coalesce(v_battery->'specs'->>'voltage', '') !~ '^[0-9]+$')
       or (coalesce(v_battery->'specs'->>'ah', '') <> '' and coalesce(v_battery->'specs'->>'ah', '') !~ '^[0-9]+$')
       or (coalesce(v_battery->'specs'->>'rangeKm', '') <> '' and coalesce(v_battery->'specs'->>'rangeKm', '') !~ '^[0-9]+$')
       or length(coalesce(v_battery->'specs'->>'voltage', '')) > 6
       or (length(coalesce(v_battery->'specs'->>'voltage', '')) = 6 and coalesce(v_battery->'specs'->>'voltage', '') > '100000')
       or length(coalesce(v_battery->'specs'->>'ah', '')) > 6
       or (length(coalesce(v_battery->'specs'->>'ah', '')) = 6 and coalesce(v_battery->'specs'->>'ah', '') > '100000')
       or length(coalesce(v_battery->'specs'->>'rangeKm', '')) > 6
       or (length(coalesce(v_battery->'specs'->>'rangeKm', '')) = 6 and coalesce(v_battery->'specs'->>'rangeKm', '') > '100000') then
      return false;
    end if;
    v_seen_ids := array_append(v_seen_ids, v_id);
  end loop;
  v_battery_ids := v_seen_ids;
  v_seen_ids := array[]::text[];

  for v_model in select value from jsonb_array_elements(v_models) loop
    v_id := lower(coalesce(v_model->>'id', ''));
    if v_id !~ '^([a-z0-9]+-)*[a-z0-9]+$'
       or length(v_id) > 80
       or length(trim(coalesce(v_model->>'name', ''))) = 0
       or coalesce(v_model->>'stockStatus', '') not in ('in_stock', 'low_stock', 'out_of_stock')
       or coalesce(v_model->>'basePrice', '') !~ '^[0-9]+$'
       or coalesce(jsonb_typeof(v_model->'compatibleBatteryIds'), '') <> 'array'
       or coalesce(jsonb_typeof(coalesce(v_model->'specs', '{}'::jsonb)), '') <> 'object'
       or length(coalesce(v_model->>'imageUrl', '')) > 2048
       or (coalesce(v_model->>'imageUrl', '') <> '' and not (
            coalesce(v_model->>'imageUrl', '') ~ '^https?://'
            or (left(coalesce(v_model->>'imageUrl', ''), 1) = '/' and left(coalesce(v_model->>'imageUrl', ''), 2) <> '//')
          ))
       or (coalesce(v_model->'specs'->>'topSpeed', '') <> '' and coalesce(v_model->'specs'->>'topSpeed', '') !~ '^[0-9]+$')
       or length(coalesce(v_model->'specs'->>'topSpeed', '')) > 6
       or (length(coalesce(v_model->'specs'->>'topSpeed', '')) = 6 and coalesce(v_model->'specs'->>'topSpeed', '') > '100000')
       then
      return false;
    end if;
    v_price := (v_model->>'basePrice')::numeric;
    if v_price <= 0 or v_price > 10000000 or v_id = any(v_seen_ids) then
      return false;
    end if;
    v_seen_ids := array_append(v_seen_ids, v_id);
    if exists (
      select 1
      from jsonb_array_elements_text(v_model->'compatibleBatteryIds') as chosen(id)
      where not (chosen.id = any(v_battery_ids))
    ) then
      return false;
    end if;
  end loop;
  return true;
exception when others then
  return false;
end;
$$;

revoke all on function public.catalog_payload_is_valid(jsonb, boolean) from public, anon, authenticated;

create or replace function public.save_admin_catalog_draft(p_expected_revision bigint, p_payload jsonb)
returns table(revision bigint, payload jsonb, updated_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_current bigint;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if not public.catalog_payload_is_valid(p_payload, false) then
    raise exception 'Catalog draft is invalid. Check names, unique slugs, positive prices, stock, and compatible batteries.' using errcode = '22023';
  end if;
  select d.revision into v_current
  from public.catalog_admin_drafts d
  where d.id = 1
  for update;
  if v_current is distinct from p_expected_revision then
    raise exception 'Catalog draft changed in another session. Reload before saving.' using errcode = '40001';
  end if;
  return query
  update public.catalog_admin_drafts d
     set payload = p_payload,
         revision = d.revision + 1,
         updated_at = now(),
         updated_by = auth.uid()
   where d.id = 1
   returning d.revision, d.payload, d.updated_at;
end;
$$;

create or replace function public.publish_admin_catalog_draft(
  p_expected_revision bigint,
  p_expected_active_publication_id uuid
)
returns table(id uuid, version bigint, payload jsonb, created_at timestamptz, parent_publication_id uuid)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_draft public.catalog_admin_drafts%rowtype;
  v_active uuid;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  -- Serialize every active-pointer change with rollback before checking revisions.
  perform pg_advisory_xact_lock(hashtext('bph.catalog_publication.active')::bigint);
  select d.* into v_draft from public.catalog_admin_drafts d where d.id = 1 for update;
  if v_draft.revision is distinct from p_expected_revision then
    raise exception 'Catalog draft changed in another session. Reload and review it before publishing.' using errcode = '40001';
  end if;
  select p.id into v_active from public.catalog_publications p where p.is_active for update;
  if v_active is distinct from p_expected_active_publication_id then
    raise exception 'The public catalog changed in another session. Reload before publishing.' using errcode = '40001';
  end if;
  if not public.catalog_payload_is_valid(v_draft.payload, true) then
    raise exception 'Cannot publish an empty or incomplete catalog. Add valid models and batteries, then review compatibility.' using errcode = '22023';
  end if;
  update public.catalog_publications set is_active = false where is_active;
  return query
  insert into public.catalog_publications(payload, parent_publication_id, is_active, created_by)
  values (v_draft.payload, v_active, true, auth.uid())
  returning catalog_publications.id, catalog_publications.version, catalog_publications.payload,
            catalog_publications.created_at, catalog_publications.parent_publication_id;
end;
$$;

create or replace function public.rollback_admin_catalog_publication(
  p_expected_active_publication_id uuid,
  p_previous_publication_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_previous uuid;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  -- Use the same transaction lock as publish_admin_catalog_draft.
  perform pg_advisory_xact_lock(hashtext('bph.catalog_publication.active')::bigint);
  select p.parent_publication_id into v_previous
  from public.catalog_publications p
  where p.id = p_expected_active_publication_id and p.is_active
  for update;
  if not found then
    raise exception 'The active public catalog changed or is missing. Reload before rolling back.' using errcode = '40001';
  end if;
  if v_previous is distinct from p_previous_publication_id then
    raise exception 'Rollback target is stale. Reload publication history before retrying.' using errcode = '40001';
  end if;
  update public.catalog_publications set is_active = false where id = p_expected_active_publication_id;
  if v_previous is null then
    return null;
  end if;
  update public.catalog_publications set is_active = true where id = v_previous;
  if not found then
    raise exception 'Previous catalog publication was not found.' using errcode = 'P0002';
  end if;
  return v_previous;
end;
$$;

revoke all on function public.save_admin_catalog_draft(bigint, jsonb) from public, anon;
revoke all on function public.publish_admin_catalog_draft(bigint, uuid) from public, anon;
revoke all on function public.rollback_admin_catalog_publication(uuid, uuid) from public, anon;
grant execute on function public.save_admin_catalog_draft(bigint, jsonb) to authenticated;
grant execute on function public.publish_admin_catalog_draft(bigint, uuid) to authenticated;
grant execute on function public.rollback_admin_catalog_publication(uuid, uuid) to authenticated;

comment on table public.catalog_admin_drafts is 'Private Admin-only versioned draft catalog; starts empty and never includes legacy site_settings.';
comment on table public.catalog_publications is 'Immutable version snapshots; anonymous users can only select the active public snapshot.';
