# match_properties: the search contract

**Date:** 2026-12-06
**Audience:** whoever reviews or calls the similarity search, including beginners.
**Status:** the contract for `supabase/migrations/20250315000001_match_properties_function.sql` and `src/lib/property-search.ts`. If the code differs from this file, stop and reconcile.

Sources: [embedding-data-model.md](embedding-data-model.md), [pgvector-setup-plan.md](pgvector-setup-plan.md) (section 6), [vector-search-learner-notes.md](vector-search-learner-notes.md), [semantic-search-requirements.md](semantic-search-requirements.md).

## 1. The ranking rule

| Item | Decision |
| --- | --- |
| Measure | **Cosine distance**, the pgvector operator `<=>`. Smaller distance means closer meaning |
| Order | **Smallest distance first**, so the best match is row 1. Ties are broken by `id`, so the same query always gives the same order (SC8) |
| Score returned | `similarity = 1 - distance`. **Higher means a better match.** Never a distance, so the column name and the sort direction agree |
| Score range | -1 to 1. Text embeddings from the planned model usually land between about 0 and 1. A score near 1 is a very close meaning |
| Which rows | Only listings whose `embedding` is not empty. Listings without one are skipped, not errors |
| How many | `match_count`, default **5**, never fewer than 1 and **never more than 20** (the function enforces it, so a caller cannot ask for everything) |

## 2. The function

`public.match_properties(query_embedding extensions.vector, match_count int default 5)`

- `query_embedding`: the search text as a vector, **1536 numbers** (`EMBEDDING_DIMENSIONS`), from the same model as the stored vectors. A function argument cannot carry a length in PostgreSQL, so a vector of another length is rejected by the `<=>` operator with a "different vector dimensions" error, not silently accepted.
- Returns, per match: `id`, `title`, `summary`, `property_type`, `city`, `region`, `asking_price`, `currency`, `similarity`. **Never the embedding itself.** Street address, unit, postal code, owner and status are not returned.

## 3. Security

- `SECURITY INVOKER`: the function runs with the **caller's** rights, so the existing Row Level Security policies apply. A signed-in sponsor can only match their own listings (requirement SC12). The function adds no filter of its own and no way around the policies.
- **Must be called with the signed-in user's client** (`createServerSupabaseClient`), never the service-role client. The service role bypasses Row Level Security and would fail SC13. To make a mistake loud, execute is granted to `authenticated` only and **revoked from `public`, `anon` and `service_role`**.
- `search_path` is empty, so every name inside the function is written with its schema (`public.property_listings`, `extensions.vector`, `operator(extensions.<=>)`). This stops another schema from replacing a name.

## 4. The TypeScript helper

`searchPropertiesByText(supabase, query, matchCount?)` in `src/lib/property-search.ts`:

1. Trims the query. Empty gives `EMPTY_QUERY`; over **1000 characters** gives `QUERY_TOO_LONG` (SC10). Neither calls the embedding service or the database.
2. Embeds the plain query text with `generatePropertyEmbedding` (the query is embedded as typed, per the data model). Any failure gives `EMBEDDING_FAILED`.
3. Calls the function with the user's client. Any database error gives `SEARCH_FAILED`.
4. Returns `{ ok: true, matches }` best first, or `{ ok: false, code, message }`. The message is friendly and never contains SQL, a key or a stack (SC11). Details are logged on the server only.

## 5. Not decided here

- **"Not close enough" cutoff (Q5, "spaceship engine parts").** The function always returns the top K, even if all of them are poor. It returns the raw `similarity` so the page step can choose a cutoff after looking at real scores. Do not pick a number before seeing them.
- The search page, the server function that calls the helper, and the empty-state wording.
- A vector index (not needed at ten rows).

## 6. How this was checked

Run in a local PostgreSQL with the real pgvector extension, not in the Supabase project: ranking order and score direction, empty and capped counts, null embeddings skipped, wrong-size query rejected, tie order, Row Level Security isolation between two users, the grants, and a re-run. The Supabase project itself is checked after the migration is applied (see the handoff).
