-- =====================================================================
-- Community Business Map: Supabase setup
-- Paste this whole file into Supabase > SQL Editor > Run.
-- Safe to re-run (it also upgrades databases set up with older versions).
--
-- Privacy: this collects no private data. Every stored field is something
-- the business chose to show publicly on the map. No emails, no addresses.
-- =====================================================================

-- The public view depends on the table, so drop it first; it's recreated below.
drop view if exists public.approved_businesses;

-- ---------- Tables ----------------------------------------------------

create table if not exists public.businesses (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text not null check (char_length(name) between 1 and 80),
  description   text not null check (char_length(description) between 1 and 280),
  category      text not null check (char_length(category) between 1 and 40),
  website       text check (website is null or (website ~* '^https?://' and char_length(website) <= 300)),
  lat           double precision not null check (lat between -90 and 90),
  lng           double precision not null check (lng between -180 and 180),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_at   timestamptz
);

-- Upgrade older setups: remove the private columns we no longer collect.
alter table public.businesses drop column if exists contact_email;
alter table public.businesses drop column if exists address;

create index if not exists businesses_status_idx on public.businesses (status);

-- People allowed to approve submissions (rows added by hand, see README).
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- ---------- Helper ----------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Row Level Security ---------------------------------------

alter table public.businesses enable row level security;
alter table public.admins     enable row level security;  -- no policies: only reachable via is_admin()

drop policy if exists "Anyone can submit a pending business" on public.businesses;
create policy "Anyone can submit a pending business"
  on public.businesses for insert
  to anon, authenticated
  with check (status = 'pending' and reviewed_at is null);

drop policy if exists "Admins can read all businesses" on public.businesses;
create policy "Admins can read all businesses"
  on public.businesses for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can update businesses" on public.businesses;
create policy "Admins can update businesses"
  on public.businesses for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete businesses" on public.businesses;
create policy "Admins can delete businesses"
  on public.businesses for delete
  to authenticated
  using (public.is_admin());

-- ---------- Public view (what the map reads) -------------------------
-- Runs with the owner's rights so it can see approved rows, but it only
-- ever exposes approved businesses.

create view public.approved_businesses
with (security_invoker = false)
as
  select id, name, description, category, website, lat, lng
  from public.businesses
  where status = 'approved';

revoke all on public.approved_businesses from anon, authenticated;
grant select on public.approved_businesses to anon, authenticated;
