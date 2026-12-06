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

## 7. The HTTP route and the page

**Route:** `POST /api/properties/search` (`src/routes/api/properties/search.ts`). A thin wrapper: it checks who is signed in, reads the body, calls `searchPropertiesByText` with the signed-in user's client and returns what the helper returns. It has no SQL, no embedding code and no ranking of its own.

- **Request:** JSON `{ "query": "..." }`, at most 10,000 bytes.
- **Signed in only.** No valid session gives 401. The search then runs as that user, so Row Level Security applies (SC12, SC13).
- **Success, 200:** `{ "query": "<trimmed text>", "results": [ ... ] }`. Each result is exactly the helper's match: `id`, `title`, `summary`, `property_type`, `city`, `region`, `asking_price`, `currency`, `similarity`, best match first. The text field is called `summary`, as in the table, not `description`.
- **Failure:** `{ "error": "<friendly message>", "results": [] }` with 400 (empty, not JSON, or over 1000 characters), 401 (not signed in), 413 (body too large) or 500 (the embedding service or the database failed). Messages never contain SQL, a key or a stack (SC11).
- Every response is `Cache-Control: no-store`, because it holds a user's private listings.

**Page:** `/search` (`src/routes/search.tsx`). A signed-out visitor is redirected to `/login` before anything renders, and the route never returns listing text without a session (SC12). It shows the server's results in the order received with the server's `similarity`. It never re-sorts, re-scores or invents a number. Decision note: the requirements brief placed search inside `/dashboard`. The dashboard header only works under the dashboard layout, so this is a standalone page with the same sign-in gate. Moving it to `/dashboard/search` later is a file move.

**Scores measured on the ten sample listings (2026-12-06)**, with the real embeddings and the same score as the function:

| Query | Best score | Notes |
| --- | --- | --- |
| Q1 quiet cabin near water | 0.564 (S2) | S1 is second at 0.551 and S8 third at 0.436. S2 (no water, strong rental income) narrowly beats S1 |
| Q2 family home near schools | 0.625 (S3) | next best 0.304 |
| Q3 downtown condo walkable | 0.566 (S4) | S5 second at 0.415 |
| Q4 400 acres of farmland | 0.726 (S6) | next best 0.362 |
| Q5 spaceship engine parts | 0.132 | no real match |

Listings that do not belong in a result reach up to about 0.36 in Q1 to Q4. A cutoff near **0.40** would separate them from real matches and would remove every Q5 result. It is a suggestion from five queries on ten listings, not a verified setting.

**Repeat searches (SC8).** The embedding service does not return exactly the same numbers for the same text on every call. Measured 2026-12-06: the same query, embedded four times, differed by up to about 0.0001 per number. So a repeated search can show a score that differs in the fourth decimal, and the **order** only changes if two listings score within roughly 0.001 of each other. The gaps in the sample data are far larger (the closest top pair, S2 and S1 for Q1, is 0.013 apart). The database function itself is fully deterministic for a given query vector, with ties broken by `id`.

**Still open: the Q5 cutoff (SC7).** The function and the route always return the top 5, so a nonsense query still shows five low-scoring results, labeled with their real scores. SC7 is not met until the cutoff is applied, on the server, in the next step.
