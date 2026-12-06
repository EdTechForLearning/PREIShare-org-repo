-- Migration: enable pgvector and give property listings an embedding
-- Plan:  docs/pgvector-setup-plan.md
-- Model: docs/embedding-data-model.md
--
-- What this file does, in order:
--   1. Turns on pgvector, the PostgreSQL add-on that stores and compares vectors.
--   2. Creates the listings table public.property_listings if it is not there yet,
--      with a primary key (id), the listing text columns (title, summary) and a
--      vector column (embedding) that holds 1536 numbers.
--   3. If the table already exists, adds just the two new columns to it.
--   4. Keeps the two new columns paired, and locks a newly created table down.
-- It adds no index and creates no security policy.
--
-- WORKS IN EITHER ORDER. This file's version number (20250315...) sorts before
-- 20250321000000_sponsors_properties_rls.sql, so on a brand-new database this file
-- runs first and creates the table; the later file then finds it, skips the
-- creation, and adds the index, trigger, privileges and policies. On a database
-- that already has the table (the current project), this file only adds the new
-- columns.
--
-- KEEP IN SYNC: the table definition in section 2 is the same as the one in
-- 20250321000000_sponsors_properties_rls.sql, plus the two embedding columns.
-- Whichever file runs first creates the table, so if one definition changes,
-- change the other in a NEW migration, never by editing an applied one.
--
-- Safe to run again: IF NOT EXISTS everywhere, and it never drops the table, so
-- existing rows are kept.
--
-- Run the whole file at once. PostgreSQL runs a multi-statement script as one
-- transaction, so a failure leaves nothing half-done.

-- ---------------------------------------------------------------------------
-- 1. Enable pgvector.
-- It lives in the "extensions" schema, the Supabase default. It must be on
-- before any column can use the vector type, so this step comes first.
-- ---------------------------------------------------------------------------

create extension if not exists vector with schema extensions;

-- ---------------------------------------------------------------------------
-- 2. The listings table, created only if it does not exist.
--
-- id is the primary key: one row per listing, and so one embedding per listing.
-- owner_id points at the sponsor's sign-in account and is what the row-level
-- security policies compare to the signed-in user.
-- title and summary are the listing's own text. They are kept as they are, so a
-- vector can always be thrown away and made again from them.
--
-- embedding: one fixed-length list of numbers per listing, made by an embedding
--   model from the title and summary. The length is 1536 and must match the model
--   used in the app code: a vector of any other length is rejected by the
--   database, and a different model with the same length would give meaningless
--   rankings. If the model changes, change this number everywhere. It is NULL
--   until a load fills it in, and search skips listings where it is NULL.
-- embedding_model: the name of the model that produced the numbers, so a mix of
--   models in one table can be spotted.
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
  updated_at    timestamptz not null default now(),

  embedding        extensions.vector(1536),
  embedding_model  text
);

comment on table public.property_listings is
  'Sponsor-owned property listings. Row Level Security limits every row to its owner.';

-- ---------------------------------------------------------------------------
-- 3. If the table already existed, it has no embedding columns yet: add them.
-- If section 2 just created them, these lines do nothing.
-- ---------------------------------------------------------------------------

alter table public.property_listings
  add column if not exists embedding extensions.vector(1536),
  add column if not exists embedding_model text;

comment on column public.property_listings.embedding is
  'pgvector embedding of the listing title and summary (1536 numbers). NULL until generated. Same model and size for every row and every search query.';

comment on column public.property_listings.embedding_model is
  'Name of the embedding model that produced the embedding. Set together with embedding.';

-- ---------------------------------------------------------------------------
-- 4a. Keep the two columns paired: a vector is stored only together with the name
--     of its model, and a model name only with a vector. A load must set both in
--     the same update.
-- ---------------------------------------------------------------------------

alter table public.property_listings
  drop constraint if exists property_listings_embedding_pair_check;

alter table public.property_listings
  add constraint property_listings_embedding_pair_check
  check ((embedding is null) = (embedding_model is null));

-- ---------------------------------------------------------------------------
-- 4b. Lock the table down, so a table created here is never open to signed-out
--     visitors, even for a moment before the other migration adds its policies.
--     Row Level Security with no policy denies every request. On the current
--     project both statements change nothing, because they are already in place.
--     The owner-only policies themselves come from
--     20250321000000_sponsors_properties_rls.sql.
-- ---------------------------------------------------------------------------

alter table public.property_listings enable row level security;

revoke all on table public.property_listings from public, anon;

-- ---------------------------------------------------------------------------
-- No index on purpose. The demo has about ten rows, so an exact comparison with
-- every row is instant and always correct. Add an index later, in its own
-- migration, once the table holds thousands of vectors and search is slow, and
-- build it after most rows have vectors, with the cosine operator class
-- (vector_cosine_ops) to match the ranking in the plan.
-- ---------------------------------------------------------------------------
