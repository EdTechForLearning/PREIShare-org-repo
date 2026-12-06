# PREIshare pgvector Setup Plan

**Date:** 2026-12-05
**Audience:** whoever writes and applies the next migration, including beginners.
**Status:** a plan, not SQL. The migration step turns it into one SQL file. This plan is written so two different agents would produce the same shape of migration. If the SQL differs from this file, stop and reconcile.

## 1. Purpose

Add the storage that semantic property search needs: turn on pgvector in the Supabase PostgreSQL database and add the embedding columns that [embedding-data-model.md](embedding-data-model.md) specifies. pgvector is an optional add-on for PostgreSQL (an "extension") that adds a vector column type and the operators that compare vectors. No search code, no embeddings and no screens are part of this step.

## 2. Source of truth (copied from the data model)

| Item | Value |
| --- | --- |
| Table | `public.property_listings`. **Created if it does not exist** (same definition as the first migration, plus the embedding columns) and **altered if it does**. On the current project it already exists with its owner column and four owner-only policies |
| New column 1 | `embedding`: vector of **1536** numbers, **nullable** |
| New column 2 | `embedding_model`: text, nullable, set whenever `embedding` is set |
| Identifier and owner | Existing `id` (primary key) and `owner_id`. Not changed |
| Embedded text | `title` plus `summary` (decided in the data model; this migration does not touch it) |
| Dimension | **1536** (gate in section 3 passed on 2026-12-06) |
| Ranking style | Cosine distance, operator `<=>`, smaller is closer (section 6) |

**Gaps in the data model that this plan fills** (review these, they are additions): the file name of the migration, which schema the extension lives in, the operator class for a future index, the pairing rule for the two columns, the rollback, and the verification queries.

## 3. Gate: pick the vector size before writing the migration

**Passed on 2026-12-06:** the size is **1536**, taken from the migration step's specification, and DIMENSION_TODO was replaced in one pass. The database stores the size inside the column type, so the embedding model chosen later **must output 1536 numbers**. If it does not, change the size in one pass before any vector is stored. The original gate is kept below for the record.

1. Choose the embedding model (a later step owns that choice and records it).
2. Read the output size from that model's documentation.
3. Replace the placeholder with that number **in one pass**, in `embedding-data-model.md`, in this plan, in the migration and in the TypeScript types.
4. Note for the choice: with the plain `vector` type, indexes (if added later) support up to 2,000 numbers per vector (check the current Supabase and pgvector documentation for the limit). A demo with no index is not affected, but a very large model output would make a later index impossible.

If the number differs between any two places, that is a defect.

## 3a. What this migration is allowed to do

1. Enable the `vector` extension.
2. Create `property_listings` if it is missing, with a primary key (`id`), the listing text columns and the two embedding columns. If it exists, add just the two columns.
3. Add the rule that keeps the two columns paired.
4. Lock a newly created table down: switch Row Level Security on and remove signed-out privileges. This changes nothing on the current project, where both are already in place.
5. Nothing else: no index, no policies (they come from the first migration), no table drop, no data change.

## 4. Migration file and order (must not be reordered)

**File:** `supabase/migrations/20250315000000_enable_pgvector_properties.sql` (the name the migration step requires). **Ordering:** its version sorts **before** the existing `20250321000000_sponsors_properties_rls.sql`. So this file **creates the table if it is missing**, using the same definition, and the later file finds it, skips the creation and adds the index, trigger, privileges and owner-only policies. It works in either order and on the current project. **Keep the two table definitions identical:** whichever file runs first creates the table, so a change to one must be made in a NEW migration, never by editing an applied file. The existing migration is not edited. It is applied the same way as before: pasted whole into the Supabase SQL Editor (no command-line tool or database URL is set up).

| Order | Step | Why this order |
| ---: | --- | --- |
| 1 | Enable the extension `vector`, in the `extensions` schema, only if it is not already enabled | The vector column type and the comparison operators do not exist until the extension is on. A column that uses the type fails to create before this |
| 2 | Create `public.property_listings` if it is missing (including `embedding`, a vector of 1536, nullable, and `embedding_model`, text, nullable), then add those two columns if an existing table lacks them | The columns depend on the extension from step 1 |
| 3 | Add one check rule named `property_listings_embedding_pair_check`: `embedding` and `embedding_model` are either both empty or both set | Stops a vector from being stored without the model that made it, so a mix of models can be detected. A load must therefore set both in the same update |
| 4 | **No index** (section 7) | An index needs the column from step 2 and gives nothing at ten rows |
| 5 | Run the verification queries (section 9), including the checks that the policies did not change | Confirms the shape before any code or data depends on it |

Conventions, to match the first migration:
- **Safe to run again:** use `if not exists` for the extension and the columns, and drop and recreate the check rule, so a second run changes nothing and keeps existing rows.
- **Type reference:** write the column type with its schema, `extensions.vector(1536)`, so the migration does not depend on the search path.
- **Caution about re-runs:** `add column if not exists` silently keeps a column that already exists with a **different** size. Verification query 2 therefore checks the size, and a mismatch means a new migration, never an edit of this one.
- **No policies are created here.** The new columns sit on the same row, so the owner-only policies from the first migration cover them. This file only switches Row Level Security on and removes signed-out privileges, which makes a table it creates safe to leave on its own (it denies everything until the policies arrive) and changes nothing on the current project.

## 5. Why "nullable" and why "no default"

The app's create form does not make embeddings, so a listing added through it has no vector until a load runs. NOT NULL would break the form. Empty is the honest state. A listing is searchable only when its `embedding` is set, and search must skip the empty ones.

## 6. Similarity: the choice for the demo

- **Choice:** cosine distance, the `<=>` operator, ordered **smallest first**. Smaller distance means closer meaning. (Cosine compares the direction two vectors point, so the length of a text does not matter much.)
- **For display:** similarity can be shown as `1 - distance` (larger is closer). The search function returns one or the other, and the sort direction must match. Getting it backward shows the worst matches first (see the review questions in [vector-search-learner-notes.md](vector-search-learner-notes.md)).
- **Where the operator lives:** because the extension is in the `extensions` schema, a function that fixes an empty search path must write the operator with its schema, `operator(extensions.<=>)`. A query run in the SQL Editor does not need this.
- **Tradeoff:** an exact scan that compares the query with every row is simple, always correct, and fast for ten rows. Approximate indexes are faster at large scale but add setup and can miss the true best match, so correctness comes first in a demo.

## 7. Vector index: out of scope at demo scale

- **Decision:** no index in this migration. The sample set is ten rows, and an exact scan is instant.
- **When to add one:** when the table holds thousands of vectors and search is measurably slow.
- **Then, in a separate migration,** create it after the column exists and after most rows have vectors, and use the operator class that matches the ranking, cosine (`vector_cosine_ops`). An index built with a different class is ignored by a cosine query.
- A later index does not change the column, so nothing here needs to be redone.

## 8. Environment values (names only, no secrets in this file)

| Name | Needed by this migration? | Notes |
| --- | --- | --- |
| `SUPABASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | No | Already documented in [env-var-checklist.md](env-var-checklist.md) |
| `SUPABASE_SERVICE_ROLE_KEY` | **No** | Not used here. Stays server-only |
| A database connection string | **No** | The migration is pasted into the SQL Editor |
| `EMBEDDING_API_KEY` (proposed name) | No, later | The embedding service's key. **Server-only secret.** Never a `VITE_` name, never committed, never in the browser bundle |
| `EMBEDDING_MODEL` (proposed name) | No, later | The model's name. Not secret. Saved into `embedding_model` and checked by the search |

The two `EMBEDDING_` names are proposals, to be finalized with the provider choice and then added to `.env.example` and the env checklist in that step, not this one.

## 9. Verification (run in the Supabase SQL Editor after the migration)

Each item says what it proves. Sketches are illustrative; the migration step writes the exact queries.

1. **The extension is installed:** look in `pg_extension` for `vector`. Expect one row, in the `extensions` schema.
2. **The new columns have the planned shape:** read `format_type(atttypid, atttypmod)` from `pg_attribute` for `embedding` on `public.property_listings`. Expect the vector type with **1536**, and `text` for `embedding_model`. This is the check that catches a wrong-size column left by an earlier run.
3. **Both are nullable:** `information_schema.columns` shows `is_nullable = 'YES'` for both.
4. **Existing data is intact:** the row count is the same as before, and every existing row has an empty `embedding`.
5. **The pairing rule exists:** `pg_constraint` lists `property_listings_embedding_pair_check`.
6. **Vector operators work:** with literal vectors, `'[1,2,3]'::extensions.vector(3) <=> '[1,2,4]'::extensions.vector(3)` returns about **0.0085**. (These sizes of 3 are only for the smoke test and have nothing to do with the real size.)
7. **A wrong size is rejected:** comparing a 3-number vector with a 2-number vector fails with a "different vector dimensions" error. This is the failure the "same model, same size" rule protects against.
8. **Security did not change:**
   - `pg_policies` still lists exactly **4** policies on `property_listings`.
   - `has_table_privilege('anon', 'public.property_listings', 'select')` is **false**.
   - Signing in as a sponsor and opening `/dashboard/properties` still works and shows only that sponsor's rows.

```sql
-- illustrative sketches only
select extname, extversion, extnamespace::regnamespace from pg_extension where extname = 'vector';

select attname, format_type(atttypid, atttypmod)
from pg_attribute
where attrelid = 'public.property_listings'::regclass and attname in ('embedding', 'embedding_model');

select '[1,2,3]'::extensions.vector(3) <=> '[1,2,4]'::extensions.vector(3) as cosine_distance;
```

## 10. Rollback

To undo: drop the pairing rule, then drop the two columns. Leave the extension installed (other things may use it and it is harmless). No listing text is lost, because the raw `title` and `summary` are separate columns.

## 11. What must happen before any embeddings are loaded

**Done in the sample-load step (2026-12-06):** items 1 to 3 below are in place. `src/server/listings.ts` selects named columns (`LISTING_COLUMNS`) and `ListingRow` omits the two embedding columns. The types in `src/lib/supabase/types.ts` include both columns, and `scripts/seed-property-embeddings.ts` writes them together. The list is kept for the record.

The migration alone is safe. **Loading vectors is not**, until these are done in the next steps:
1. The three `select('*')` calls in `src/server/listings.ts` name their columns, so a stored vector is not sent to the page with every listing.
2. The `Row`, insert and update types in `src/lib/supabase/types.ts` include the two columns.
3. The load writes `embedding` and `embedding_model` together, because of the pairing rule.

## 12. Out of scope

- Generating real embeddings, the embedding helper, the sample load and the search function.
- The search page and API.
- Any change to policies or privileges, or making listings readable by anyone but their owner.
- A vector index, hybrid keyword and vector ranking, filters and re-ranking.
- Automatic embedding of new or edited listings.
- Several embeddings per listing and a separate embeddings table.

## 13. Open questions

- Which model is used? It must output 1536 numbers (section 3).
- Should the sample load use the demo sponsor's own session under RLS, or a one-off local script with the service-role key? This is decided in the sample-load step, and the app itself never uses the key.
- Is the pairing rule wanted, or is a note enough? It is included here because it makes a model mix detectable.

## 14. Handoff

The migration step implements **only** sections 4 steps 1 to 3 (and the verification in 9), using the table, column names and size from [embedding-data-model.md](embedding-data-model.md), and must not silently change the size, the table name or any policy.
