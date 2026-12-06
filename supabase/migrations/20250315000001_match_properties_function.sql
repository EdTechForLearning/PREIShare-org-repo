-- Migration: the similarity search function, match_properties
-- Contract: docs/match-properties-contract.md
-- Needs:    20250315000000_enable_pgvector_properties.sql (the table and its embedding column)
--
-- What it does: given the search text as a vector, it returns the listings whose own
-- embedding is closest, best first, each with a score where HIGHER MEANS A BETTER MATCH.
--
-- HOW CLOSENESS IS MEASURED
--   The <=> operator is pgvector's cosine DISTANCE: 0 means the same direction (same
--   meaning), larger means further apart. So the best match has the SMALLEST distance and
--   the list is ordered ascending. The score is converted with  similarity = 1 - distance
--   so the number a person sees goes up as the match improves. The column name and the sort
--   direction must agree: ordering by distance ascending and ordering by similarity
--   descending are the same ranking, and this function does the first.
--
-- WHO MAY SEE WHAT
--   SECURITY INVOKER means the function runs with the CALLER's rights, so the Row Level
--   Security policies on property_listings still apply and a signed-in sponsor only ever
--   matches their own listings. Call it with the signed-in user's client, never the
--   service-role client (which bypasses Row Level Security).
--
-- ORDER OF FILES: this file sorts right after the pgvector migration, which creates the
-- table, so it works on a brand-new database. It adds no table, column or policy.
--
-- Safe to run again (create or replace; the grants can be repeated). Run the whole file.

create or replace function public.match_properties(
  -- The search text as a vector: 1536 numbers from the same model as the stored vectors.
  -- A function argument cannot carry a length, so a vector of another length is rejected
  -- by the <=> operator below ("different vector dimensions") instead of being accepted.
  query_embedding extensions.vector,
  -- How many matches to return. Default 5, clamped to 1..20 below.
  match_count     int default 5
)
returns table (
  id            uuid,
  title         text,
  summary       text,
  property_type text,
  city          text,
  region        text,
  asking_price  numeric,
  currency      text,
  similarity    double precision   -- 1 - cosine distance. HIGHER = BETTER MATCH.
)
language sql
stable
security invoker
-- Empty search path: every name below carries its schema, so no other schema can
-- replace a table, type or operator that this function uses.
set search_path = ''
as $$
  select
    p.id,
    p.title,
    p.summary,
    p.property_type,
    p.city,
    p.region,
    p.asking_price,
    p.currency,
    -- <=> is cosine distance (smaller = closer). 1 - distance turns it into a score
    -- where larger = closer.
    (1 - (p.embedding operator(extensions.<=>) query_embedding))::double precision
      as similarity
  from public.property_listings as p
  -- A listing with no vector yet cannot be ranked. Skip it, do not fail.
  where p.embedding is not null
  -- Best first: smallest distance first. The id breaks ties, so the same query always
  -- returns the same order.
  order by p.embedding operator(extensions.<=>) query_embedding asc, p.id asc
  -- Never fewer than 1, never more than 20, and an empty value means the default of 5.
  limit least(greatest(coalesce(match_count, 5), 1), 20);
$$;

comment on function public.match_properties(extensions.vector, int) is
  'Top matches for a query vector by cosine distance, best first. similarity = 1 - distance, higher is better. Runs as the caller, so Row Level Security limits it to the caller''s own listings. match_count is clamped to 1..20.';

-- A new function can be run by everyone by default. Take that away, then give it only to
-- signed-in users. service_role is left out on purpose: it bypasses Row Level Security,
-- and a search must never run that way.
revoke all on function public.match_properties(extensions.vector, int)
  from public, anon, service_role;

grant execute on function public.match_properties(extensions.vector, int)
  to authenticated;

-- Ask the API layer to notice the new function straight away.
notify pgrst, 'reload schema';
