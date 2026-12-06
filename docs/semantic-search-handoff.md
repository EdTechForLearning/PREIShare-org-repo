# PREIshare semantic search: handoff

**Date:** 2026-12-06
**Audience:** a mentor or teammate picking this up, including beginners. It takes about five minutes to read.
**Status:** built, verified on sample data, and working locally and on the live site. It is a demo slice, not a production feature.

**Where each fact comes from.** Square brackets point to the source doc and section:
**[Req]** `docs/semantic-search-requirements.md`, **[Data]** `docs/embedding-data-model.md`, **[Plan]** `docs/pgvector-setup-plan.md`, **[Ver]** `docs/semantic-search-verification.md`. Facts about the code point to a file path. If a number here disagrees with a source doc, the source doc wins. Please fix this file.

## 1. Client story recap

PREIshare helps buyers and investors find properties by describing what they want in everyday words. Example: "quiet cabin near water with good rental upside". [Req §1]

**Keyword search** only matches exact words. The best lakeside listing says "A-frame retreat on the shore of Pine Lake" and never uses "cabin", "water" or "quiet", so a keyword search finds nothing. [Req §1] **Semantic search** compares meaning instead. The listing text and the query are each turned into a list of numbers (an **embedding**). Listings whose numbers are closest to the query's come first. [Req §1]

**What we built:** a small version of this on ten fake sample listings. A signed-in sponsor types a query and sees their own listings, best match first, with a score.

**What it does today for the client's query** (the real demo account, localhost, 2026-12-06) [Ver: Check as the real demo sponsor]:

| Rank | Listing | Score (higher is closer) |
| ---: | --- | ---: |
| 1 | Log lodge in the mountains with a hot tub | 0.564 |
| 2 | A-frame retreat on Pine Lake with a private dock | 0.551 |
| 3 | Beachfront duplex with ocean views | 0.436 |
| 4 | Four-bedroom house on a cul-de-sac | 0.351 |
| 5 | Wooded lot with a creek, used for hunting | 0.350 |

The two right answers (the lake retreat and the beachfront duplex) are in the top 3, and the farmland and the industrial building are not. **One honest flaw:** the mountain lodge has no water but comes first, by 0.013. See section 5. The keyword baseline returns **0 listings** for this query. [Ver: Requirements traceability, SC3 and SC9]

## 2. Stakeholder goals and what was delivered

| Stakeholder goal | What we delivered | Where to look |
| --- | --- | --- |
| Search by meaning, not exact words | A server-only module that turns text into a 1536-number embedding, and a search helper that uses it | `src/lib/embeddings/generate.ts`, `src/lib/embeddings/types.ts`, `src/lib/property-search.ts` |
| Keep each vector next to its listing | Two new columns, `embedding` and `embedding_model`, on the existing `public.property_listings` table (no separate table) [Data §3, §7] | `supabase/migrations/20250315000000_enable_pgvector_properties.sql` |
| Rank matches, best first | A database function `match_properties` using cosine distance, plus the helper that calls it | `supabase/migrations/20250315000001_match_properties_function.sql`, `src/lib/property-search.ts` |
| A search never shows someone else's listing | The function runs as the signed-in user, so the existing owner-only Row Level Security policies apply. Search sits behind sign-in [Req §3] | `supabase/migrations/20250321000000_sponsors_properties_rls.sql`, `docs/match-properties-contract.md` |
| Something a stakeholder can try | A sign-in-protected API route and a simple search page | `src/routes/api/properties/search.ts`, `src/routes/search.tsx` |
| Proof it works on known data | Ten fake listings, a re-runnable seed script, and a written verification | `data/sample-properties.json`, `scripts/seed-property-embeddings.ts`, `docs/semantic-search-verification.md` |
| The embedding key stays secret | Key read only on the server, never a `VITE_` name, checked in files, history and the browser bundle [Ver: SC14] | `docs/env-var-checklist.md`, `.env.example` |

## 3. Architectural decisions

Every value below is a real choice from the source docs or the code.

| Decision | What we chose | Source |
| --- | --- | --- |
| Table | `public.property_listings`. The embedding is two extra columns, not a new table | [Data §3] |
| Text that is embedded | The title, a blank line, then the summary. If the summary is empty, the title alone. The word "null" is never written | [Data §6] |
| Not embedded, on purpose | Price, status, dates, ids, owner, street address, unit, postal code, **property type, city and region** | [Data §6] |
| The query | Embedded as the plain text the user typed (trimmed) | [Data §6]; `src/lib/property-search.ts` |
| Vector size | **1536** numbers. It must equal the column type `extensions.vector(1536)` and `EMBEDDING_DIMENSIONS` | [Data §7], [Plan §3] |
| Model | `text-embedding-3-small` from an OpenAI-style service. **A tutorial default, not a confirmed team decision** | [Req §8 Q1], [Ver: Environment] |
| Columns | `embedding` (nullable, 1536 numbers) and `embedding_model` (text). A rule keeps them paired: both set or both empty | [Data §7], [Plan §4] |
| Distance | **Cosine distance**, the pgvector operator `<=>`. Smaller distance is closer | [Plan §6] |
| Score shown | `similarity = 1 - distance`. **Higher means a better match** | `supabase/migrations/20250315000001_match_properties_function.sql` |
| Order | Best match first, ties broken by `id` so the order is stable | same function |
| Top-K (how many) | Default **5**, at least 1, at most **20** (enforced in the database function) | same function; `src/lib/property-search.ts` |
| "Not close enough" cutoff | Matches scoring below **0.25** are dropped by the helper, so a nonsense query shows "No close matches". Chosen from 18 measured queries: nonsense tops out at 0.166 and correct answers start at 0.357 | [Req §8 Q2], [Ver: Refine cycle] |
| Where embeddings are made | In the app, in TypeScript on the server (`src/lib/embeddings/generate.ts`, marked server-only so the browser build fails if it is imported). **Not** inside the database | `src/lib/embeddings/generate.ts` |
| Where they are stored | In Supabase PostgreSQL with the pgvector extension, installed in the `extensions` schema | [Plan §4] |
| Seed path | `scripts/seed-property-embeddings.ts` reads `data/sample-properties.json`, embeds each listing and upserts by fixed id, so re-running makes no duplicates | `scripts/seed-property-embeddings.ts`, [Ver: Data checks] |
| Index | **None.** Ten rows do not need one. Add one later in its own migration, using the cosine operator class `vector_cosine_ops` | [Plan §7] |
| Migration order | `20250315000000` (extension, table-if-missing, columns, pairing rule), then `20250315000001` (function), then `20250321000000` (trigger, grants, policies). The first file creates the table if it is missing, so a brand-new database works in file order | [Plan §4] |
| Who may search | Signed-in users, over their own listings. The function runs as the caller, and execute is granted to signed-in users only | [Req §3], [Ver: SC13] |
| Where the page lives | A standalone `/search` page with its own sign-in redirect. **The brief said inside `/dashboard`**; the dashboard header only works under the dashboard layout, so it was kept standalone | [Req §3], [Ver: Other notes] |

## 4. In scope and out of scope

**In scope, and done** [Req §7]
- Ten fake sample listings, each with a stored embedding, owned by a demo sponsor account.
- pgvector added by a new migration, without editing the existing one.
- One similarity search path: a SQL function plus a TypeScript helper, running under Row Level Security.
- A sign-in-protected API route and a search page with loading, empty and error states.
- A written verification of queries Q1 to Q5 and criteria SC1 to SC15 [Ver].

**Out of scope for this slice** [Req §7]
- Buyer or investor accounts, or any change to who can read which rows. Listings are readable only by their owner.
- Filters (price, bedrooms, status), maps, saved searches and alerts.
- Hybrid keyword and vector ranking.
- Automatic embedding of new or edited listings.
- Production scale: billing and rate-limit operations, batch jobs, queues, re-embedding schedules.
- Images, documents and other languages. Design polish and mobile work.

**A correction to avoid confusion:** sign-in and per-owner isolation **are** part of this slice and were verified [Ver: SC12, SC13]. What is out of scope is hardening beyond that (rate limits) and any buyer-facing access.

## 5. Demo limitations (be honest)

- **Tiny, hand-written data.** Ten listings. The relevance cutoff (0.25) was measured on them, with this one model. A different model or a bigger, messier data set needs it measured again. [Ver: Remaining limitations]
- **One known ranking flaw.** For Q1 and for the short query "cabin", the mountain lodge (no water) ranks above the lakeside A-frame. The cause is the sample text, not code. We chose not to tune the data to the test. [Ver: Refine cycle]
- **The cutoff trims the worst results, not all weak ones.** Unrelated listings can still appear if they score above 0.25 (in Q1, the house at 0.351 and the wooded lot at 0.350). [Ver: Known ranking weaknesses]
- **New or edited listings are not searchable.** Only the ten samples have embeddings. A listing made through the form has none until someone embeds it. [Req §7], [Data §7], [Ver: Remaining limitations]
- **Scores shift slightly between identical searches.** The embedding service returns numbers that differ by about 0.0001, so a score can differ in the fourth decimal. The order only changes between near-ties. [Ver: SC8]
- **No rate limit.** Each search is one paid call to the embedding service. Only signed-in users can reach it, but one user could run up cost. [Ver: Remaining limitations]
- **The live site was confirmed by hand only.** After the key was added in Vercel and the site redeployed, the same results as localhost were reported. No automated run was made against it. [Ver: Live site]
- **The verification scripts are not in the repo.** The automated checks in the report ran from outside the repo. The repo has **no test script and no CI**, and `scripts/` holds only the seed script. A teammate cannot re-run those exact checks without rewriting them. (Action 2 below fixes this.)
- **The keyword baseline was simulated in a script**, not run as a database query. [Ver: Keyword-trap check]
- **Search speed was not measured**, so the 5-second target is unchecked. [Req §8 Q5], [Ver: Not run]
- **Real sponsor text must not be sent to the outside embedding service without a separate decision.** The demo only sends fake listings. [Req §8]
- **No real "why did this match" explanation.** The page shows the title, a snippet and a score, nothing more.

## 6. How to re-run the demo

Use a beginner-safe order. Stop at the first step that fails and read its note.

1. **Apply the migrations** in the Supabase SQL Editor, one file at a time, in file-name order: `20250315000000_enable_pgvector_properties.sql`, then `20250315000001_match_properties_function.sql`, then `20250321000000_sponsors_properties_rls.sql` (already applied on the current project; all three are safe to run again). Each should say "Success. No rows returned". Then check [Plan §9]:
   ```sql
   select extname, extnamespace::regnamespace from pg_extension where extname = 'vector';
   select attname, format_type(atttypid, atttypmod) from pg_attribute
   where attrelid = 'public.property_listings'::regclass and attname in ('embedding','embedding_model');
   select proname, prosecdef, proconfig from pg_proc where proname = 'match_properties';
   ```
   Expect `vector` in `extensions`, `vector(1536)` and `text`, and one function row with `prosecdef` false and `search_path=""`.
2. **Set environment variables** in the git-ignored `.env.local`. Names only, see `.env.example` and `docs/env-var-checklist.md`:
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL` (the project address and the public key).
   - `EMBEDDING_API_KEY` (**secret**, from your OpenAI account; never a `VITE_` name). `EMBEDDING_MODEL` is optional and defaults to `text-embedding-3-small`.
   - For the seed script only: `SUPABASE_SERVICE_ROLE_KEY` (**secret**, local use only) and `SEED_OWNER_EMAIL` (the demo sponsor's sign-in email).
3. **Create the demo sponsor** by signing up in the app, and put that exact email in `SEED_OWNER_EMAIL`.
4. **Load the samples.** First `node scripts/seed-property-embeddings.ts --check` (no keys needed). Then `node --env-file=.env.local scripts/seed-property-embeddings.ts`. Expect ten "Seeded" lines and "10 of 10 sample listings now have an embedding". It is safe to run again.
5. **Start the app:** `npm run dev`, sign in as the demo sponsor, and open `http://localhost:3000/search`. (There is no link to it in the dashboard yet. Type the address.)
6. **Try the queries** from [Req §5] and compare with [Ver: Query results]:
   - "quiet cabin near water with good rental upside": lake retreat and beachfront duplex in the top 3.
   - "family-friendly home close to good schools": the four-bedroom house first.
   - "downtown condo walkable to restaurants": the city loft first.
   - "400 acres of working farmland": the farmland first.
   - "spaceship engine parts": "No close matches".
7. **For the live site:** set `EMBEDDING_API_KEY` in Vercel (Settings, Environment Variables, a normal server variable), redeploy, and repeat step 6. **Do not** put `SUPABASE_SERVICE_ROLE_KEY` in Vercel. The app never needs it. [Ver: Live site]

**If something looks wrong:**
- "Search is not available right now": the embedding key is missing or wrong in that environment, or the embedding service is down. The server log line starting `property search:` gives a short code.
- "No close matches" for every query: the seed has not run for this account, or you are signed in as a different account.
- Redirected to the login page: you are not signed in.

## 7. Next Sprint 5 actions

Ordered by value. Each says what to change and when it is done. Items 1 and 2 first.

1. **Embed new and edited listings.** *Why:* today only the ten samples can be found. [Data §8, §13 Q5], [Req §8 Q3]
   - **Decide first:** sending real sponsor text to an outside service needs its own decision. [Req §8]
   - **Change:** in `src/server/listings.ts`, after `createListing` and `updateListing` save, call `generatePropertyEmbedding` and write `embedding` and `embedding_model` **in the same update** (the pairing rule requires it). If embedding fails, keep the listing saved and leave the vector empty. Log the error code only.
   - **Add** `scripts/reembed-listings.ts` to fill rows where `embedding` is empty or `embedding_model` differs from the current model.
   - **Decide** what an edit to title or summary does to the old vector: clear it, or regenerate it. [Data §13 Q5]
   - **Done when:** a listing made through the form appears in search without running the seed script, and a failed embedding does not block saving.
2. **Move the checks into the repo.** *Why:* the report's checks cannot be re-run by a teammate today.
   - **Add** `data/search-eval.json` (each query, the listing that must be first or in the top N, and the listings that must not appear) and `scripts/eval-search.ts` that runs it against the helper under Row Level Security and prints pass or fail with scores.
   - **Start with** Q1 to Q5 [Req §5], the three paraphrase queries (T1 to T3) [Ver: Keyword-trap check] and the 18 calibration queries (12 with a known right answer, 6 nonsense) listed in `docs/match-properties-contract.md`, section 7.
   - **Grow** the sample set to 30 or more listings with several paraphrases per intent. Re-measure the 0.25 cutoff with it.
   - **Done when:** one command prints pass or fail for SC3 to SC7 and the gap between the best nonsense score and the weakest correct score.
3. **Add a rate limit and a cost cap.** In the route `src/routes/api/properties/search.ts`, limit searches per user per minute and return a friendly 429. Set a monthly spending limit on the embedding account. Name an owner for key rotation. *Done when* the 21st search in a minute (or your chosen limit) is refused with a clear message.
4. **Filters combined with meaning.** Add a **new** migration (never edit an applied one) that adds optional parameters to `match_properties`, for example maximum price (`asking_price`), `property_type` and `city`. Keep the same grants as the current function: no `public`, `anon` or `service_role` execute, and `authenticated` only. Accept the same fields in the route and add controls to the page. **Note:** bedrooms are not a column on `property_listings` [Data §5], so a bedroom filter needs a new column first. *Done when* Q1 with a price limit returns only listings under it and the isolation test still passes.
5. **Move the page under the dashboard,** as the brief intended. [Req §3] Create `src/routes/dashboard/search.tsx`, add `/dashboard/search` to `DashboardPath` and the nav items in `src/components/dashboard/navConfig.ts`, and remove or redirect `src/routes/search.tsx`. *Decision so far:* on 2026-12-06 Isaac B chose to keep the page standalone for this tutorial, so this move is optional and the mentor may overrule it.
6. **Decide what CI does.** There is no CI and no test script today. Suggested: run `npx tsc --noEmit` and `npm run build` on every pull request. Adding a test runner is a new dependency and needs sign-off. Keep live embedding calls out of CI (cost, and a secret key). *Done when* the team has written down what runs automatically and what stays manual.
7. **Hybrid keyword and vector search.** Add a full-text column on title and summary with an index, return both ranks, and merge them with a documented rule such as reciprocal rank fusion. Do this **after** item 2, so the change can be measured against the eval set. *Done when* an exact-phrase query ranks the exact matches first and Q1 to Q4 do not get worse.
8. **Watch search quality without storing private text.** Log the number of results, the top score and the time taken. **Do not log the query text**: it can hold private details, and the current code deliberately logs only error codes.
9. **Fix or accept the Q1 ordering.** Either reword the lodge or the lake retreat summary in `data/sample-properties.json` and re-run the seed, or record it as accepted. [Ver: Refine cycle]
10. **Add a vector index** only when the table holds thousands of listings and search is measurably slow. Use a separate migration with the cosine operator class `vector_cosine_ops`. [Plan §7]

## 8. Open questions for the mentor or next owner

- Is `text-embedding-3-small` (1536 numbers) the production choice? Changing it means changing the size in the column, the migration, `EMBEDDING_DIMENSIONS` and the docs in one pass, and re-embedding every row. [Plan §3, §13]
- Should the city and region be added to the embedded text? It might help queries about place and might add noise. [Data §13 Q3]
- Should the property type list gain a residential value? The six allowed values do not describe a house or a lakeside retreat, so the samples use the nearest value. This would change a database rule. [Data §13 Q4]
- Should an edit to a listing's title or summary clear its vector or re-embed it? [Data §13 Q5]
- Is a model name enough, or should each vector also record when it was made? [Data §13 Q6]
- How should a future buyer-facing search read listings without weakening the owner-only policies? [Req §8 Q4]
- What search time is acceptable? It has not been measured. [Req §8 Q5]
- Who owns the embedding cost budget and key rotation, and what is the monthly limit?
- Is the standalone `/search` page acceptable, or should it move under `/dashboard`? (Isaac B kept it standalone for the tutorial. The brief asked for `/dashboard`, so the mentor should confirm.)

## 9. Sources used for this handoff

- `docs/semantic-search-requirements.md`
- `docs/embedding-data-model.md`
- `docs/pgvector-setup-plan.md`
- `docs/semantic-search-verification.md`

Also read to confirm facts about the code: `docs/match-properties-contract.md` (the search function's rules), `docs/env-var-checklist.md`, and the files named in section 2.
