-- Migration: enable pgvector and add embedding columns to property_listings
-- Plan:  docs/pgvector-setup-plan.md
-- Model: docs/embedding-data-model.md
--
-- What this file does, in order:
--   1. Turns on pgvector, the PostgreSQL add-on that stores and compares vectors.
--   2. Adds two columns to the EXISTING table public.property_listings:
--        embedding        a list of 1536 numbers that stands for a listing's meaning
--        embedding_model  the name of the model that made those numbers
--   3. Adds one rule that keeps those two columns paired.
-- It creates no new table, adds no index, and changes no security rule.
--
-- ORDER WARNING: the table this file changes is created by
-- 20250321000000_sponsors_properties_rls.sql, whose version number sorts AFTER
-- this file's. On a database that already has the table (the current project),
-- run this file as is. On a brand-new database, run the 20250321... file first.
-- The check below stops with a clear message if the table is missing.
--
-- Safe to run again: it uses IF NOT EXISTS, and it never drops the table, so
-- existing rows are kept.
--
-- Run the whole file at once. PostgreSQL runs a multi-statement script as one
-- transaction, so a failure leaves nothing half-done.

-- ---------------------------------------------------------------------------
-- 0. Stop early, with a readable message, if the table is not there yet.
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regclass('public.property_listings') is null then
    raise exception
      'public.property_listings does not exist. Apply 20250321000000_sponsors_properties_rls.sql first, then run this file.';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 1. Enable pgvector.
-- It lives in the "extensions" schema, the Supabase default. It must be on
-- before any column can use the vector type, so this step comes first.
-- ---------------------------------------------------------------------------

create extension if not exists vector with schema extensions;

-- ---------------------------------------------------------------------------
-- 2. Add the embedding columns.
--
-- embedding: one fixed-length list of numbers per listing, made by an embedding
--   model from the listing's title and summary. The length is 1536 and must match
--   the model used in the app code: a vector of any other length is rejected by
--   the database, and a different model with the same length would give
--   meaningless rankings. If the model changes, change this number everywhere.
--   It is NULL until a load fills it in (listings made through the form have no
--   embedding yet), and search skips listings where it is NULL.
--
-- embedding_model: the name of the model that produced the numbers, so a mix of
--   models in one table can be spotted.
--
-- The raw title and summary stay in their own columns, untouched, so a vector
-- can always be thrown away and made again.
-- ---------------------------------------------------------------------------

alter table public.property_listings
  add column if not exists embedding extensions.vector(1536),
  add column if not exists embedding_model text;

comment on column public.property_listings.embedding is
  'pgvector embedding of the listing title and summary (1536 numbers). NULL until generated. Same model and size for every row and every search query.';

comment on column public.property_listings.embedding_model is
  'Name of the embedding model that produced the embedding. Set together with embedding.';

-- ---------------------------------------------------------------------------
-- 3. Keep the two columns paired: a vector is stored only together with the name
--    of its model, and a model name only with a vector. A load must set both in
--    the same update.
-- ---------------------------------------------------------------------------

alter table public.property_listings
  drop constraint if exists property_listings_embedding_pair_check;

alter table public.property_listings
  add constraint property_listings_embedding_pair_check
  check ((embedding is null) = (embedding_model is null));

-- ---------------------------------------------------------------------------
-- No index on purpose. The demo has about ten rows, so an exact comparison with
-- every row is instant and always correct. Add an index later, in its own
-- migration, once the table holds thousands of vectors and search is slow, and
-- build it after most rows have vectors, with the cosine operator class
-- (vector_cosine_ops) to match the ranking in the plan.
--
-- No policy or privilege changes either: the new columns sit on the same row,
-- so the existing owner-only Row Level Security already covers them.
-- ---------------------------------------------------------------------------
