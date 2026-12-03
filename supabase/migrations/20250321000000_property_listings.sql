-- Migration: property_listings
-- Implements docs/data-model/property-listings-schema.md.
-- Review notes and apply steps: docs/data-model/rls-policy-review.md.
--
-- Run the whole file at once. Postgres runs a multi-statement script as one
-- transaction when it is sent as a single query (as the Supabase SQL Editor
-- and `supabase db push` do), so a failure leaves nothing half-created.

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.property_listings (
  id            uuid primary key default gen_random_uuid(),

  -- The sponsor who owns the row. Defaults to the signed-in user so the app
  -- does not need to send it; the insert policy below also checks it.
  -- Deleting the auth user deletes their listings (decision in the design doc).
  owner_id      uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,

  title         text not null check (btrim(title) <> ''),
  summary       text,

  property_type text not null
                  check (property_type in
                    ('multifamily', 'office', 'retail', 'industrial', 'mixed_use', 'land')),

  street        text not null check (btrim(street) <> ''),
  unit          text,
  city          text not null,
  region        text,
  postal_code   text,
  country       text not null default 'US',

  asking_price  numeric(14, 2) check (asking_price is null or asking_price >= 0),
  currency      text not null default 'USD'
                  check (currency in ('USD', 'CAD', 'EUR', 'GBP')),

  status        text not null default 'draft'
                  check (status in ('draft', 'published', 'under_offer', 'sold', 'archived')),

  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.property_listings is
  'Sponsor-owned property listings. Row Level Security limits every row to its owner.';

-- ---------------------------------------------------------------------------
-- Index
-- Every query filters on owner_id. (A status index can wait; see the design doc.)
-- ---------------------------------------------------------------------------

create index property_listings_owner_id_idx
  on public.property_listings (owner_id);

-- ---------------------------------------------------------------------------
-- Timestamps
-- On every update: refresh updated_at and keep created_at as it was.
-- ---------------------------------------------------------------------------

create function public.property_listings_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger property_listings_before_update
  before update on public.property_listings
  for each row
  execute function public.property_listings_before_update();

-- ---------------------------------------------------------------------------
-- Privileges
-- Supabase grants new public tables to anon and authenticated by default.
-- Remove everything from anon, then grant authenticated only what it needs.
-- Row Level Security below still limits which rows authenticated can touch.
-- ---------------------------------------------------------------------------

revoke all on table public.property_listings from public, anon;

grant select, insert, update, delete
  on table public.property_listings to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- With RLS on, an action with no matching policy is denied. There is no policy
-- for anon, so logged-out users get nothing. No policy uses USING (true).
-- (select auth.uid()) is evaluated once per statement, not once per row.
-- ---------------------------------------------------------------------------

alter table public.property_listings enable row level security;

-- Read: only your own listings.
create policy "property_listings_select_own"
  on public.property_listings
  for select
  to authenticated
  using (owner_id = (select auth.uid()));

-- Create: the new row must be owned by you.
create policy "property_listings_insert_own"
  on public.property_listings
  for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

-- Edit: only your own rows (USING), and the result must still be yours
-- (WITH CHECK), so a row cannot be handed to another sponsor.
create policy "property_listings_update_own"
  on public.property_listings
  for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Delete: only your own rows.
create policy "property_listings_delete_own"
  on public.property_listings
  for delete
  to authenticated
  using (owner_id = (select auth.uid()));
