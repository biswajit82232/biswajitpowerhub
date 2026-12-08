-- Additive and private. No publication, existing data update, or auth relaxation.
begin;

create table if not exists public.power_hub_post_drafts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 120),
  body text not null check (length(btrim(body)) between 1 and 1600),
  channel text not null check (channel in ('website', 'google-business', 'social')),
  archived boolean not null default false,
  revision integer not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists public.power_hub_desk_history (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  actor_id uuid not null,
  operation text not null,
  target text not null,
  catalog_revision bigint unique,
  previous_catalog jsonb
);
alter table public.power_hub_post_drafts enable row level security;
alter table public.power_hub_desk_history enable row level security;
revoke all on public.power_hub_post_drafts, public.power_hub_desk_history from public, anon, authenticated;
grant select, insert, update on public.power_hub_post_drafts to authenticated;
grant select (id, changed_at, operation, target, catalog_revision)
  on public.power_hub_desk_history to authenticated;

drop policy if exists "approved admin post drafts" on public.power_hub_post_drafts;
create policy "approved admin post drafts" on public.power_hub_post_drafts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "approved admin desk history" on public.power_hub_desk_history;
create policy "approved admin desk history" on public.power_hub_desk_history
  for select to authenticated using (public.is_admin());

create or replace function public.power_hub_post_change()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' then
    new.revision := 0;
  else
    new.id := old.id;
    new.revision := old.revision + 1;
  end if;
  new.updated_at := now();
  insert into public.power_hub_desk_history(actor_id, operation, target)
    values (auth.uid(), case when tg_op = 'INSERT' then 'post.create'
       when new.archived and not old.archived then 'post.archive'
       when not new.archived and old.archived then 'post.restore'
       else 'post.edit' end, new.id::text);
  return new;
end $$;
revoke all on function public.power_hub_post_change() from public, anon, authenticated;
drop trigger if exists power_hub_desk_post_change on public.power_hub_post_drafts;
create trigger power_hub_desk_post_change before insert or update on public.power_hub_post_drafts
  for each row execute function public.power_hub_post_change();

-- Call the established draft saver in the same transaction as the audit record.
-- Direct Inventory edits retain their existing permissions and are not logged here.
create or replace function public.power_hub_desk_catalog_change(
  p_revision bigint, p_operation text, p_target text, p_payload jsonb
) returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare
  before_row public.catalog_admin_drafts%rowtype;
  prior jsonb;
  next_revision bigint;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_operation is null or p_operation not in (
      'catalog.stock', 'catalog.add', 'catalog.edit', 'photo.add', 'photo.detach', 'catalog.undo')
    or p_target is null or p_target !~ '^[a-z0-9][a-z0-9:-]{0,95}$' then
    raise exception 'Unknown draft action' using errcode = '22023';
  end if;
  select d.* into before_row from public.catalog_admin_drafts d where d.id = 1 for update;
  if before_row.revision is distinct from p_revision then
    raise exception 'Another edit has changed this draft' using errcode = '40001';
  end if;
  if p_operation = 'catalog.undo' then
    select h.previous_catalog into prior from public.power_hub_desk_history h
     where h.catalog_revision = p_revision;
    if prior is null then
      raise exception 'No desk change to undo at this revision' using errcode = '40001';
    end if;
  else
    prior := p_payload;
  end if;
  select s.revision into next_revision
    from public.save_admin_catalog_draft(p_revision, prior) s;
  -- Keep one undo snapshot, not an unbounded series of private catalogue copies.
  update public.power_hub_desk_history set previous_catalog = null where previous_catalog is not null;
  insert into public.power_hub_desk_history(actor_id, operation, target, catalog_revision, previous_catalog)
    values(auth.uid(), p_operation, p_target, next_revision, before_row.payload);
  return next_revision;
end $$;
revoke all on function public.power_hub_desk_catalog_change(bigint,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.power_hub_desk_catalog_change(bigint,text,text,jsonb) to authenticated;
commit;
