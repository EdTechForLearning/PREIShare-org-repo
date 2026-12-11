# Saved Properties feature brief

Status: topic 1 draft. This topic builds the shortlist. It does not merge.
Branch: feature/saved-properties

## Actor

The only actor is the signed-in investor: the person who is logged in and chooses to save a property.

- That person may read and change only their own shortlist.
- Another investor must not see or edit those saved rows.
- A visitor who is not signed in must not open the shortlist.
- The login screen says "Sponsor sign in" and "New sponsor?" (`src/routes/login.tsx`), while the dashboard and home page say "investor" (`src/routes/_site/index.tsx`, `src/components/dashboard/AppShell.tsx`). Both words mean one signed-in account here. The shortlist key is that account's user id (`auth.uid()`), not a shared company list.

Hiding a Save button in the browser is not enough. The database must refuse other people's rows.

## What the investor needs

- Save a listing they can already read from the listings table named in the inspection log (today, their own).
- Remove a property from their own shortlist.
- Open a /saved page that requires sign-in.
- From a saved property, see More like this by reusing the existing `match_properties` similarity search. Do not add a new embedding column or a new match function.

## Decision: build on the existing owner-only rules

The listings table `property_listings` is owner-only by design. Its row rules let a signed-in account read only rows where `owner_id` is that account's own id (`supabase/migrations/20250321000000_sponsors_properties_rls.sql`). `docs/data-model/rls-policy-review.md` records this as "Other sponsors cannot read published listings: by design", and says that letting investors or other sponsors read published listings would be a new, deliberate policy and a requirements change. `match_properties` runs with the caller's rights (`security invoker`), so More like this also returns only the caller's own listings today.

Decision for this topic: build the shortlist on those rules and do not widen who can read listings.

- An investor can save only a listing they can already read, which today means their own.
- `saved_properties` gets its own owner-only row rules. Its insert rule also checks that the listing being saved is one the caller can read, so a saved row cannot point at someone else's listing.
- More like this keeps returning only the caller's own listings.
- No change to `property_listings`, its row rules, or `match_properties`.

Why: letting other accounts read listings is a security and privacy change that needs its own human decision and a second named reviewer, and it should not ride along inside a feature that merges to Production in topic 2.

Left for later, not built here: letting investors save and search other sponsors' published listings. If sponsors expect that, the read-policy decision comes first, as separate work.

## Do not recreate

Leave these alone. They already exist in this repo:

- The TanStack Start app. Do not scaffold a new app.
- The existing listings table `property_listings`. Do not rename it and do not create a second listings table.
- pgvector and the existing `embedding` column on `property_listings`. Do not enable pgvector again and do not add a second embedding column.
- The existing `match_properties` function, the `/search` page and `src/lib/property-search.ts`. Reuse them.
- `.github/workflows/pr-ci.yml`. Do not add a second continuous integration workflow and do not edit that file in topic 1.
- The one Vercel Hobby project recorded in `docs/vercel-hobby-setup.md`. Do not create a new hosting project. Do not paste secrets, passwords or `.env` lines into this brief.

## Topic split

- Topic 1 (this work): inspect the repo and build the shortlist on branch feature/saved-properties. Stop before the merge pull request.
- Topic 2: demo, open a pull request, wait for a green pr-ci check, human review, merge, then confirm the same Production URL.

## Inspection log

Every path below is a file I opened on disk on this branch.

| Area | Path I opened | What it already does (one sentence) | Decision |
| --- | --- | --- | --- |
| App shell or routes | `src/routes/__root.tsx` (routes under `src/routes/`, `package.json`) | The root route of the TanStack Start app, with `/login`, `/auth/signup`, `/search`, `/dashboard/*` and `/api/properties/search` as file routes. | Extend, do not replace |
| Supabase server or browser client | `src/lib/supabase.server.ts` and `src/lib/supabase.client.ts` (this pair exists; `src/lib/supabase/` holds only `types.ts`) | The server file is server-only and the client file is browser-safe and uses only the public URL and anon key, so Row Level Security does the protecting. | Reuse |
| Listings table and row rules | `supabase/migrations/20250321000000_sponsors_properties_rls.sql` and `docs/data-model/rls-policy-review.md` | Table name: `property_listings`, with an owner-only select, insert, update and delete rule on `owner_id = auth.uid()`. | Do not recreate this table |
| Search or match_properties | `supabase/migrations/20250315000001_match_properties_function.sql`, `src/routes/search.tsx`, `src/lib/property-search.ts` | `match_properties` ranks listings by embedding similarity as the caller (`security invoker`), and `/search` is sign-in only and calls it through `src/lib/property-search.ts`. | Reuse for More like this |
| CI workflow | `.github/workflows/pr-ci.yml` | Runs install, typecheck, build, lint, and test on pull requests | Do not add a second workflow |
| Hosting notes | `docs/vercel-hobby-setup.md` | One Hobby project and a Production URL already exist | Same project; no secrets copied here |

## Planned pieces (requirements only, no code in this file)

- A later `saved_properties` table, keyed to the signed-in user id, with its own row rules so each investor sees only their own rows. Every new table in `public` needs its own `revoke` and policies, because Supabase's default grants apply to every new table (`docs/data-model/rls-policy-review.md`).
- Save and remove controls on existing property cards and search results.
- A /saved route that requires sign-in, using the same `beforeLoad` pattern as `src/routes/search.tsx`.
- More like this that calls the existing similarity helper, limited to the same listings the caller can already read.

## Out of scope for topic 1

- Merging to main.
- A new Vercel project.
- New secrets in git.
- Rewriting listings, embeddings, or pr-ci.yml.
- Widening who can read `property_listings`. That needs its own human decision and a second reviewer.

## Check before commit

- I opened every path in the inspection log.
- No API keys, passwords, or environment-variable values are in this file.
- This commit adds this brief only.
