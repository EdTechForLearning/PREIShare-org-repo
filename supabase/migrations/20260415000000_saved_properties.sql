-- Migration: private shortlist ("saved properties") for signed-in investors.
-- Contract: docs/saved-properties/data-model.md. Brief: docs/saved-properties/feature-brief.md.
--
-- Adds ONLY public.saved_properties. It does not create or alter the listings table
-- (public.property_listings, from 20250321000000_sponsors_properties_rls.sql), does not
-- touch pgvector or the embedding column, and does not touch match_properties.
--
-- One row is one note: "this signed-in person saved that listing".
--   user_id      the investor who saved it; policies compare it to auth.uid()
--   property_id  the existing listing it points at (a pointer, not a copy)
--
-- Privacy: Row Level Security is on, and there is one policy per action for the
-- authenticated role only. There is no policy for anon, and no policy uses USING (true).
-- (select auth.uid()) is evaluated once per statement, not once per row.
--
-- Decision from the brief: the shortlist is built on the existing owner-only rules, so
-- a saved row may only point at a listing the caller can already read. The insert and
-- update checks below enforce that with an exists() lookup that runs under the caller's
-- own rights, so Row Level Security on property_listings applies to it. A foreign key
-- alone would not do this: foreign key checks run with the table owner's rights.
--
-- Safe to run again: the table and index use "if not exists", and policies are dropped
-- and recreated by name.

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table if not exists public.saved_properties (
  id          uuid primary key default gen_random_uuid(),

  -- The investor who saved the listing. Defaults to the signed-in user, and the
  -- policies below also check it. Deleting the auth user deletes their shortlist.
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,

  -- The listing that was saved. If the listing is deleted, its saved notes go with it,
  -- so no row points at a missing listing.
  property_id uuid not null
                references public.property_listings (id) on delete cascade,

  created_at  timestamptz not null default now(),

  -- The same investor cannot save the same listing twice.
  constraint saved_properties_user_property_unique unique (user_id, property_id)
);

-- "Show my saves" looks rows up by user_id, so index it.
create index if not exists saved_properties_user_id_idx
  on public.saved_properties (user_id);

comment on table public.saved_properties is
  'Private per-investor shortlist. Each signed-in user can read and change only their own rows.';

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.saved_properties enable row level security;

-- Read: only your own saved rows.
drop policy if exists "saved_properties_select_own" on public.saved_properties;
create policy "saved_properties_select_own"
  on public.saved_properties
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Create: the new row must be yours, and the listing must be one you can read.
drop policy if exists "saved_properties_insert_own" on public.saved_properties;
create policy "saved_properties_insert_own"
  on public.saved_properties
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.property_listings pl
      where pl.id = saved_properties.property_id
    )
  );

-- Edit: only your own rows (USING), and the result must still be yours and still point
-- at a listing you can read (WITH CHECK), so a row cannot be handed to another investor.
drop policy if exists "saved_properties_update_own" on public.saved_properties;
create policy "saved_properties_update_own"
  on public.saved_properties
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.property_listings pl
      where pl.id = saved_properties.property_id
    )
  );

-- Delete: only your own rows.
drop policy if exists "saved_properties_delete_own" on public.saved_properties;
create policy "saved_properties_delete_own"
  on public.saved_properties
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Privileges
-- Supabase grants new tables to anon by default. Remove everything from public and
-- anon, then grant authenticated only what it needs. Row Level Security is the real
-- lock; these lines make the intent obvious: visitors may not even try.
-- ---------------------------------------------------------------------------

revoke all on table public.saved_properties from public, anon;
grant select, insert, update, delete
  on table public.saved_properties to authenticated;

-- Supabase's default privileges also give every new table TRUNCATE, REFERENCES and
-- TRIGGER for authenticated, and a grant does not remove them. Row Level Security does
-- not apply to TRUNCATE, so take those three back. authenticated keeps only the four
-- privileges above.
revoke truncate, references, trigger
  on table public.saved_properties from authenticated;
