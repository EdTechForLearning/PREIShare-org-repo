# Saved Properties — Sprint 7, Topic 1

Status: Topic 1 work is taking place on the existing `feature/saved-properties` branch. This document records the plan; it does not itself implement the feature.
Current branch: `feature/saved-properties`

## Actor

The only actor for Saved Properties is the signed-in investor: the person who chooses to save a property.

- That investor may read and change only their own shortlist.
- Another investor must not see or edit those saved rows.
- A visitor who is not signed in must not open the shortlist.
- The shortlist is keyed to the signed-in account's user id (`auth.uid()`), not a shared company list.
- Existing authentication pages use sponsor-facing wording, including “Sponsor login,” “sponsor dashboard,” and “sponsor account.” This copy does not change the Saved Properties actor: the feature is for the signed-in investor.

Hiding a Save button in the browser is not enough. The database must enforce ownership of saved rows.

## What the investor needs

- Save a property that already exists in `public.property_listings`.
- Remove a property from their own shortlist.
- Open a `/saved` page that requires sign-in.
- From a saved property, see “More like this” by reusing the existing `match_properties` similarity search.
- Do not add a new embedding column or a new match function.

## Do not recreate

Leave these existing project resources alone:

- The existing TanStack Start application; do not scaffold another app.
- The Supabase server and browser clients; reuse the existing clients.
- The existing `public.property_listings` table and its RLS policies; do not rename or create a second listings table.
- The existing `embedding` column on `public.property_listings`; do not enable pgvector again or add another embedding column.
- The existing `public.match_properties` function and search page; reuse them for “More like this.”
- `.github/workflows/pr-ci.yml`; do not add another CI workflow or edit this workflow for Saved Properties.
- The existing Vercel Hobby project documented in `docs/vercel-hobby-setup.md`; do not create another hosting project.

Do not put secrets, passwords, credentials, or `.env` values in this brief.

## Topic split

- **Topic 1 — current work on `feature/saved-properties`:** inspect the existing PREIshare repository; create this Saved Properties feature brief; build the signed-in investor's property shortlist; and implement and test the feature on this existing branch. Complete the implementation before moving on to the merge pull request.
- **Topic 2 — after Topic 1 is complete:** demonstrate the completed Saved Properties feature; create a pull request from `feature/saved-properties` into `main`; confirm the existing `pr-ci` workflow passes with a green check; obtain human review before merging; merge the pull request into `main`; and confirm the feature works on the same existing Vercel Production URL.
- The existing Vercel Production deployment is already completed. Reuse the documented project and Production URL; do not create another project.

## Inspection log

The supplied inspection paths were confirmed to exist and were opened. No path substitutions were needed. The older migration files noted below also exist; they are documented for context only and were not modified or applied.

| Area | Path(s) opened | What is already implemented | Decision |
| --- | --- | --- | --- |
| Application routes and authentication | `src/routes/__root.tsx`; `src/routes/login.tsx`; `src/routes/auth/login.tsx`; `src/routes/auth/signup.tsx`; `src/routes/dashboard.tsx`; `src/lib/auth/session.ts` | The root route provides the shared app shell; login/signup use Supabase auth and session helpers; the dashboard route checks for a verified user and redirects signed-out visitors to `/login`. The auth pages use sponsor-facing copy, while Saved Properties is for the signed-in investor. | Extend the existing app and auth flow; do not replace them. |
| Supabase clients | `src/lib/supabase.client.ts`; `src/lib/supabase.server.ts`; `src/lib/supabase/client.ts`; `src/lib/supabase/server.ts` | Browser and cookie-backed server Supabase clients already exist; the server modules include anon-key clients, and one also defines a server-only service-role client for privileged operations. | Reuse the appropriate existing clients; do not create a parallel client setup. |
| Listings table and row rules | `supabase/migrations/20250321000000_property_listings.sql` | Creates `public.property_listings` and owner-only authenticated select, insert, update, and delete policies using `sponsor_id = auth.uid()`. | Use `public.property_listings`; do not recreate or rename it. |
| Semantic search | `supabase/migrations/20261029214300_add_property_listing_embeddings.sql`; `supabase/migrations/20261029214400_create_match_properties_function.sql`; `src/routes/search.tsx`; `src/routes/api/properties/search.ts`; `src/lib/property-search.ts` | The later migrations add a 1536-dimensional `embedding` to `public.property_listings` and define authenticated `public.match_properties`; the search UI, API route, and server helper generate query embeddings and call the RPC for ranked matches. | Reuse the current search implementation for “More like this”; do not add another embedding or match function. |
| CI workflow | `.github/workflows/pr-ci.yml` | On pull requests to `main`, installs dependencies and runs typecheck, build, lint, and test. | Keep this workflow; do not add a second CI workflow. |
| Vercel deployment | `docs/vercel-hobby-setup.md` | Documents the existing single Hobby project and Production URL; the first Production deployment is recorded as Ready, with an incognito check passing. Production deployment is already completed. | Reuse the existing project and Production URL; do not create a new project. |

### Older migration files — context only

- `supabase/migrations/20250315000000_enable_pgvector_properties.sql` creates the older `public.properties` table with a separate embedding column.
- `supabase/migrations/20250315000001_match_properties_function.sql` defines an older `match_properties` variant targeting `public.properties`.
- These older files coexist with the later `public.property_listings` search implementation recorded above. Do not modify or apply them as part of Topic 1.

## Topic 1 implementation requirements

- Add a `saved_properties` table linked to the signed-in user and existing `public.property_listings`, with row-level rules so each investor can access only their own saved rows.
- Add save and remove controls to appropriate existing property cards and search results.
- Add a `/saved` route that requires sign-in.
- Add “More like this” from a saved property by reusing the existing similarity-search helper/function.

## Out of scope for Topic 1

- Demonstrating the completed feature, opening the pull request, obtaining review, or merging it to `main`; those are Topic 2 steps.
- Modifying existing authentication behavior, existing functionality unrelated to Saved Properties, existing migrations, or the CI workflow.
- Creating another Vercel project or adding secrets to the repository.
- Rewriting the listings table, embeddings, or `match_properties`.

## Check before commit

- Every path in the inspection log has been confirmed to exist and opened.
- No `REPLACE_WITH` placeholders remain.
- No API keys, passwords, credentials, or environment-variable values are in this file.
- Topic 1 implementation and testing are complete on the existing `feature/saved-properties` branch before moving to Topic 2.
- This documentation change does not add or modify any other file.
