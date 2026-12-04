# Sprint 4 Topic 2 Handoff: Sponsor Sign-In and Protected Listings

**Date:** 2026-12-03
**Audience:** PREIshare stakeholders (sections 1, 5 and 6) and the next learner or developer (everything else).
**Verification status:** 20 of 22 check rows pass and 2 are not-run in [security-verification-checklist.md](security-verification-checklist.md), tested on `main` at bdb653b. Nothing failed. See section 5 for what is still open.

## At a glance

- A sponsor can sign up, sign in and sign out. The dashboard is closed to anyone who is not signed in.
- A signed-in sponsor can add property listings and see them again. They are stored in PostgreSQL.
- **Each sponsor sees only their own listings.** The database enforces this, and it was tested with two accounts, including direct calls to the database that skip the app.
- **The service-role (secret) key is not in the browser code, the built client files, the tracked files or the git history.**
- This is not "fully secure". It is a tested baseline with named gaps. Section 5 lists them.

## 1. Client story outcomes: what sponsors can do now

"Row Level Security" (RLS) means the database itself checks every request and only returns or accepts the rows the signed-in user owns.

| Client need | What exists now | Where it was checked |
| --- | --- | --- |
| Sponsors sign in securely | Email and password sign-up, sign-in and sign-out. Visitors who are not signed in are sent to `/login`. | Checklist rows 2.1 to 2.7 |
| Sponsors see only their own properties | The list at `/dashboard/properties` returns only the signed-in sponsor's rows. A new sponsor sees "No properties yet". | Rows 3.1 to 3.3, 5.1 |
| Sponsors create properties they own | The form at `/dashboard/properties/new` has no owner field. The server sets the owner from the session, and the database checks it again. | Rows 4.1 to 4.3 |
| One sponsor cannot read or change another's rows | Direct database calls as a second sponsor read 0 rows and changed 0 rows. A forged owner was rejected. | Row 5.2 |
| Secret keys stay out of the browser | Only the project URL and the public anon key are exposed to the browser. | Rows 1.1 to 1.5 |

## 2. Architecture decisions

Short, settled, and recorded in [sponsor-auth-requirements.md](sponsor-auth-requirements.md) and [data-model-and-rls-matrix.md](data-model-and-rls-matrix.md).

- **Auth sessions:**
  - Supabase Auth handles accounts. Sign-in, sign-up and sign-out run in server functions (`src/lib/auth/session.ts`), so the browser never holds the login session.
  - The session lives in a cookie that page scripts cannot read.
  - The dashboard layout asks the server to verify the user on every visit and redirects everyone else to `/login`.
- **One table, no sponsors table:** a sponsor is a row in Supabase Auth. Listings live in `property_listings`, and each row's `owner_id` points at the Auth user. (An earlier draft assumed a `sponsors` table. It does not exist.)
- **RLS isolation:** four own-row policies (read, add, change, delete) compare `owner_id` to the signed-in user's id. Signed-out visitors have no privileges on the table. The page filter is only a second line of defense.
- **Server-only secrets:**
  - `src/lib/supabase.server.ts` holds the user-scoped client and a separate admin client that uses the service-role key. Nothing in the app uses the admin client yet.
  - The file's `.server.ts` name makes the build fail if browser code imports it (tested).
  - Only names starting with `VITE_` reach the browser, so a secret must never start with `VITE_`. See [env-var-checklist.md](env-var-checklist.md).
- **The database is the security boundary,** not the page. Hiding things in React protects nothing, because anyone can call the database API directly with the public key.

## 3. Source documents (read these first)

| Doc | Path | What it is for |
| --- | --- | --- |
| Requirements | [docs/sponsor-auth-requirements.md](sponsor-auth-requirements.md) | Actors, stories, non-goals, success criteria and the threat list |
| Data model and RLS matrix | [docs/data-model-and-rls-matrix.md](data-model-and-rls-matrix.md) | The `property_listings` columns and the allow or deny table per operation |
| Env checklist | [docs/env-var-checklist.md](env-var-checklist.md) | Which variables are client-safe and which are server-only |
| Security verification | [docs/security-verification-checklist.md](security-verification-checklist.md) | What was tested, the results, and the remaining gaps |

Related, from the same sprint: the earlier whole-feature handoff [handoff/sprint4-auth-listings-decisions.md](handoff/sprint4-auth-listings-decisions.md), the policy explanations in [data-model/rls-policy-review.md](data-model/rls-policy-review.md), and the click-by-click Supabase setup in [setup/supabase-env-checklist.md](setup/supabase-env-checklist.md).

## 4. Map of key implementation files

| Path | Role |
| --- | --- |
| `supabase/migrations/20250321000000_sponsors_properties_rls.sql` | Creates `property_listings`, turns RLS on, adds the four own-row policies, removes signed-out access. Safe to run again. |
| `src/lib/supabase.client.ts` | Browser-safe client (public URL and anon key only). Currently unused; see section 5. |
| `src/lib/supabase.server.ts` | Server-only clients: the user-scoped one the app uses, and the admin one it does not. |
| `src/lib/auth/session.ts` | Server functions for `getUser`, `signIn`, `signUp`, `signOut`. |
| `src/routes/login.tsx` | Sponsor sign-in page. |
| `src/routes/auth/signup.tsx` | Sponsor sign-up page. |
| `src/routes/dashboard.tsx` | The dashboard layout and the sign-in guard for every page under `/dashboard`. |
| `src/routes/dashboard/properties.tsx` | A pass-through layout for the properties pages. |
| `src/routes/dashboard/properties.index.tsx` | The protected property list. |
| `src/routes/dashboard/properties.new.tsx` | The create form, which calls the server. |
| `src/server/listings.ts` | Server functions to list, create and update a sponsor's listings (owner from the session). |
| `src/lib/listings/schema.ts` | Input validation for listings. It has no owner field. |
| `src/components/dashboard/Header.tsx` | Shows the signed-in email and the Sign out button. |
| `.env.example` | The variable names with placeholders only. |

Two overlaps to know about: `/dashboard/listings` (cards, in `src/routes/dashboard/listings/`) shows the same data as `/dashboard/properties`, and both have their own create form. They were both kept. The investor home at `/dashboard` is still sample data.

## 5. Known limitations

Copied from the verification checklist and the work itself. Nothing here is rounded up to "done".

**Not run in the verification**
- **Hosting settings (row 1.6):** nobody has checked that `SUPABASE_SERVICE_ROLE_KEY` is absent from the Vercel settings. It should be, because nothing uses it. This is Isaac's to confirm.
- **The app's update function for another sponsor's id (row 5.3):** not exercised, because no screen calls it. The database-level checks cover the same rule.

**Residual risks accepted for this stage**
- A live session cookie that is stolen by other means keeps working until it expires or its owner signs out. A cookie copied before sign-out was rejected after it.
- No rate limiting or CSRF protection was added to the sign-in functions beyond Supabase's own.
- The cookie's Secure flag is set only in production and was read from the code, not observed.
- Tests ran on the dev server in headless Edge. No real phone, Safari or Firefox was used, and the live deployment was not tested while signed in.
- Real sign-up with the confirmation email was not scripted (email confirmation is on). The tests used accounts created through the admin API. Isaac's manual sign-up on the live site is the evidence for that path.
- The test scripts are not saved in the repo, and there is no CI or automated test run. The checks cannot be repeated by a teammate without rewriting them.
- The browser client (`src/lib/supabase.client.ts`) cannot be imported from routed code without a config option in `vite.config.ts` that needs sign-off. Nothing needs it today.
- A route file (`properties.index.tsx`) imports the server module inside a server function. It is safe and was confirmed by the bundle scan, but it relies on the framework's build guard.

**Product gaps**
- Listing fields are minimal. There are no images, documents, contacts or financial details beyond the asking price.
- There is no edit or delete screen. The database allows a sponsor to change or delete only their own rows.
- A sponsor can set any listing status themselves. There is no approval step.
- There are no sponsor invites, roles or organizations. One account owns its own listings.
- There is no password reset screen.

## 6. Recommended next work

Pick one theme with stakeholders. Each builds on the current sign-in, table and RLS, and none should move a secret into the browser.

1. **CI secret injection and automated isolation tests (recommended first).**
   - Save the two-account check as repeatable tests, run `typecheck`, the 9-error check and `build` on every pull request, and store keys in the host's or CI's secret store.
   - Add a build step that fails if a `VITE_` name contains `SERVICE`, `SECRET` or `PRIVATE`, or if the built client files contain the service-role key.
   - This closes the "not repeatable" and "manual checks only" gaps and protects everything that follows.
2. **Richer listing fields and edit or delete screens.** Add columns as new migration files (never edit the existing one), extend `src/lib/listings/schema.ts`, and add screens that use the update function and policies that already exist.
3. **Sponsor invites or a role model,** if more than one person manages a sponsor account. This needs new tables and new RLS policies. The service-role key should not be used as a shortcut.

## 7. Checklist for the next learner

- [ ] Read the four source documents in section 3 before changing sign-in, RLS or environment variables.
- [ ] Copy `.env.example` to `.env.local` and fill in your own values. Never commit real values, never paste them into chat, and never give a secret a `VITE_` name.
- [ ] After any change to a policy, a Supabase client or a route that touches listings, re-run the checks in [security-verification-checklist.md](security-verification-checklist.md) and update the statuses honestly (`not-run` is allowed).
- [ ] Keep the service-role key in server-only code and out of hosting settings until a feature needs it.
- [ ] Every new table needs its own RLS policies and its own removal of signed-out privileges before it is used.
- [ ] Confirm the two open rows (1.6 and 5.3) before telling anyone the topic is fully verified.
- [ ] Run `npm run typecheck`, `npm run typecheck:errors` (exactly 9 intentional errors) and `npm run build`.
