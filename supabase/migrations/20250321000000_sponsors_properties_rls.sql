-- Migration: sponsor-owned property listings with Row Level Security
-- Implements docs/data-model-and-rls-matrix.md (the contract) and
-- docs/data-model/property-listings-schema.md (column rules).
-- Review notes and apply steps: docs/data-model/rls-policy-review.md.
--
-- What the matrix specifies, and so what this file creates:
--   * ONE table, property_listings, owned through owner_id -> auth.users.
--   * No separate sponsors or profiles table: a sponsor is an Auth user.
--   * Four own-row policies (select, insert, update, delete) for authenticated.
--   * No policy and no privileges for anon.
-- Nothing else is created.
--
-- Run the whole file at once. Postgres runs a multi-statement script as one
-- transaction when it is sent as a single query (as the Supabase SQL Editor
-- and `supabase db push` do), so a failure leaves nothing half-created.
--
-- Safe to run again: tables, indexes and functions use IF NOT EXISTS or
-- CREATE OR REPLACE, and triggers and policies are dropped and recreated. The
-- table itself is never dropped, so existing rows are kept. (If the table
-- already exists with a different shape, CREATE TABLE IF NOT EXISTS leaves it
-- as it is; change an existing table with a new migration file instead.)

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table if not exists public.property_listings (
  id            uuid primary key default gen_random_uuid(),

  -- The sponsor who owns the row. Defaults to the signed-in user so the app
  -- does not need to send it; the insert policy below also checks it.
  -- Deleting the auth user deletes their listings (decision in the matrix).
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
-- Every query filters on owner_id. (A status index can wait; see the matrix.)
-- ---------------------------------------------------------------------------

create index if not exists property_listings_owner_id_idx
  on public.property_listings (owner_id);

-- ---------------------------------------------------------------------------
-- Timestamps
-- On every update: refresh updated_at and keep created_at as it was.
-- ---------------------------------------------------------------------------

create or replace function public.property_listings_before_update()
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

drop trigger if exists property_listings_before_update on public.property_listings;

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
drop policy if exists "property_listings_select_own" on public.property_listings;
create policy "property_listings_select_own"
  on public.property_listings
  for select
  to authenticated
  using (owner_id = (select auth.uid()));

-- Create: the new row must be owned by you.
drop policy if exists "property_listings_insert_own" on public.property_listings;
create policy "property_listings_insert_own"
  on public.property_listings
  for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

-- Edit: only your own rows (USING), and the result must still be yours
-- (WITH CHECK), so a row cannot be handed to another sponsor.
drop policy if exists "property_listings_update_own" on public.property_listings;
create policy "property_listings_update_own"
  on public.property_listings
  for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Delete: only your own rows.
drop policy if exists "property_listings_delete_own" on public.property_listings;
create policy "property_listings_delete_own"
  on public.property_listings
  for delete
  to authenticated
  using (owner_id = (select auth.uid()));
