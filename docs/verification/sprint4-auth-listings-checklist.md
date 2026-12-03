# Sprint 4 Auth and Listings Verification Checklist

**Project:** PREIshare dashboard
**Date:** 2026-12-02
**Verifier:** Isaac B, with Claude Code running the scripted checks
**Environment:** local dev server (`npm run dev`) against the PREIshare Supabase project (project ref omitted), plus unauthenticated requests to the Vercel deployment
**Source documents:** [supabase-env-checklist.md](../setup/supabase-env-checklist.md) and [rls-policy-review.md](../data-model/rls-policy-review.md)

## How to use this doc

Mark each row **PASS**, **FAIL** or **NOT RUN**. Evidence is one sentence of what was done and seen. A row is only PASS if the test was run; anything not run says so.

## How this was tested

A script drove headless Microsoft Edge through the real login, new-listing and listings pages in separate browser contexts (one per user, which is the same isolation as a private window), and also made direct database calls as User B with the public anon key and B's own session token. Both test accounts were created through the Supabase admin API with email already confirmed, because email confirmation is on in this project and a new sign-up needs a real inbox. Both accounts and their listings were deleted afterward (0 users and 0 rows left). The script is not saved in the repo. Nothing here used a real browser on a phone, a screen reader, or a person clicking.

---

## 1. Database and migration

| # | Check | Result | Evidence |
|---|--------|--------|----------|
| 1.1 | `property_listings` exists in Supabase | PASS | An admin read of the table succeeded and returned 0 rows before the test. |
| 1.2 | RLS is enabled on the listings table | PASS | I did not view the dashboard toggle, but User B's own-token read of the table returned 0 of User A's rows and the anon key got `42501`, which cannot happen with RLS off. |
| 1.3 | Policies match `docs/data-model/rls-policy-review.md` (select, insert, update, delete scoped to owner) | NOT RUN | Behavior matched for select, insert, update and delete against another user's row (see 4.3), but I did not list the four policy names; check Authentication then Policies in the Supabase dashboard. |
| 1.4 | Migration file present: `supabase/migrations/20250321000000_property_listings.sql` | PASS | The file is the only entry in `supabase/migrations/` in the repo. |

## 2. Authentication and session

| # | Check | Result | Evidence |
|---|--------|--------|----------|
| 2.1 | Sponsor can sign up with email and password | PASS | Isaac reported creating an account on the live site on 2026-12-02, and this run only confirmed the sign-up form rejects a short password ("Use a password of at least 8 characters.") because a real sign-up needs an inbox. |
| 2.2 | Sponsor can log in via `src/routes/auth/login.tsx` | PASS | The UI sign-in landed on `/dashboard` with the account email shown in the header. |
| 2.3 | Signed-out user hitting `/dashboard` (or listings) is redirected to login | PASS | Raw requests to `/dashboard`, `/dashboard/listings` and `/dashboard/listings/new` each returned 307 to `/auth/login`, and the browser ended on `/auth/login`. |
| 2.4 | Sign-out clears session; protected pages no longer load data | PASS | After clicking Sign out there were 0 session cookies, `/dashboard/listings` redirected to `/auth/login`, and the listing title was absent from the response. |

## 3. Listings happy path (User A)

| # | Check | Result | Evidence |
|---|--------|--------|----------|
| 3.1 | Create listing via UI (title, address, fields per schema) succeeds | PASS | Submitting the form created "Verification Lofts A" with type, street, city and a $1,250,000 price. |
| 3.2 | New row visible on `src/routes/dashboard/listings/index.tsx` | PASS | After signing in again, `/dashboard/listings` showed one card with that title and $1,250,000. |
| 3.3 | Data matches Postgres, not mock arrays in the client | PASS | An admin query found the row owned by User A with price 1250000, and the title does not appear in either fixture file. |
| 3.4 | Server path used: create and read go through `src/server/listings.ts` | PASS | The browser made 2 `/_serverFn/` calls and 0 direct requests to the Supabase host. |

## 4. Row Level Security (User B)

| # | Check | Result | Evidence |
|---|--------|--------|----------|
| 4.1 | Second account User B can sign up or log in | PASS | User B signed in through the UI, using an account created with the admin API because email confirmation blocks a script from signing up. |
| 4.2 | User B cannot see User A's listings in the UI | PASS | User B's listings page showed the empty state, no cards, and no trace of User A's title. |
| 4.3 | Direct read as User B shows no foreign rows | PASS | Direct calls with the anon key and B's token returned 0 rows for select-all and select-by-A's-id, rejected an insert naming A as owner (`42501`), changed 0 rows on update and delete, and A's row was unchanged afterward. |
| 4.4 | User B can create their own listing and only see their own | PASS | B created "Verification Plaza B" and saw exactly 1 card, then User A saw exactly 1 card (their own), and Postgres held 1 row per user. |

## 5. Secret hygiene audit

| # | Check | Result | Evidence |
|---|--------|--------|----------|
| 5.1 | `.env` with real values is not committed | PASS | `git check-ignore` matched `.env.local` and `.env.production` to `.gitignore` line 7, and `.env.example` is the only env file in `git ls-files`. |
| 5.2 | `.env.example` has placeholder values only | PASS | All 4 variables hold `your-...` placeholders, and 0 key-shaped strings (`eyJ...`, `sb_secret_...`, `sb_publishable_...`) exist in any tracked file. |
| 5.3 | Repo search: no service-role key material in source, docs or client bundle config | PASS | `service_role` and `SUPABASE_SERVICE_ROLE_KEY` appear by name only in 4 tracked files, the real values appear in 0 tracked files and 0 commits in all history, and the only code read is `process.env.SUPABASE_SERVICE_ROLE_KEY` in `src/lib/supabase/server.ts`. |
| 5.4 | Browser-exposed env only uses public names | PASS | `src/` reads only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` through `import.meta.env`, which matches `docs/setup/supabase-env-checklist.md`. |
| 5.5 | Client bundle and network traffic do not carry the service-role key | PASS | After `npm run build`, 0 files in `.output/public` contain the key value, `SUPABASE_SERVICE_ROLE_KEY`, `createAdminSupabaseClient` or `service_role`, and the browser made 0 direct Supabase requests in the test. |

## 6. Gaps fixed this session

| Gap | Agent fix summary | Re-test result |
|-----|-------------------|----------------|
| None found in this pass | No code or policy was changed; only this checklist was added. | n/a |

## 7. Sign-off

- [x] Client story covered: sponsors can log in; listings load from Postgres under RLS; secrets kept out of the client bundle
- [ ] All critical rows above are PASS (row 1.3 is NOT RUN and needs a look at the policy names in the Supabase dashboard)
- [x] No real secrets written into this markdown file

**Overall:** PASS, with one row not run (1.3).

**Notes for handoff (Step 12):**
- Repo gates at 2026-12-02: `npm run typecheck` exits 0 and `npm run typecheck:errors` reports exactly 9 intentional errors.
- Email confirmation is on, so a scripted real sign-up is not possible; Isaac's manual live sign-up, sign-in and sign-out are the evidence for those paths.
- On the Vercel deployment, an unauthenticated visitor gets 307 to `/auth/login` for `/dashboard`, `/dashboard/listings` and `/dashboard/listings/new`, and `/auth/login` and `/auth/signup` return 200; a signed-in listings test on the live site was not run.
- There is no edit or delete screen for listings, although the database allows a sponsor to edit or delete only their own rows.
- Still untested anywhere: a real phone or Safari or Firefox, and the dashboard's policy names (row 1.3).
