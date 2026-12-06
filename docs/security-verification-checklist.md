# Security verification checklist: PREIshare sponsor auth and properties

**Date:** 2026-12-03
**Verifier:** Isaac B (reviewer), with Claude Code running the scripted checks
**Build / branch:** `main` at bdb653b
**Environment:** local dev server (`npm run dev`) against the PREIshare Supabase project (project ref omitted); static checks on the repo; `npm run build` output for the bundle scan
**Related docs:** [sponsor-auth-requirements.md](sponsor-auth-requirements.md), [env-var-checklist.md](env-var-checklist.md), [data-model-and-rls-matrix.md](data-model-and-rls-matrix.md)

Status values: `pass` | `fail` | `not-run`. A row is `pass` only if the check was run and the result is in the Notes.

## How this was tested

- **Static checks (section 1):** file reads, `git grep`, `git ls-files`, a scan of the git history for the real key values (counts only, never printed), and a scan of the built client files in `.output/public` after `npm run build`.
- **Live checks (sections 2 to 5):** one script drove headless Microsoft Edge through the real pages with three throwaway sponsor accounts (A, B and a new one), all created through the Supabase admin API with email already confirmed, and deleted afterward (0 users and 0 listing rows left). Sponsor A was seeded with one listing. The script also made direct database calls as B using the public key and B's own session token, which skips the app entirely.
- **Not covered:** a real browser or phone, the production deployment signed in, and a real email sign-up (a script cannot confirm an email). See section 7.
- **Repo gates at this commit:** `npm run typecheck` exits 0, `npm run typecheck:errors` reports exactly 9 intentional errors, `npm run build` exits 0.

---

## 1. Environment and secret hygiene

| # | Check | How you verified | Status | Notes |
|---|--------|------------------|--------|-------|
| 1.1 | Browser-safe client (`src/lib/supabase.client.ts`) uses only public URL + anon key | Read the file and listed every env read | pass | It reads only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, imports only `@supabase/supabase-js` and a types file, and its one "secret" word is a generic comment sentence. |
| 1.2 | Service-role key used only in the server module, or not at all | `git grep` for the key name in `src/`, and for importers of each client module | pass | The name appears in code only at `src/lib/supabase.server.ts` lines 79 and 80, inside the admin function that no route calls. The server module is imported by `session.ts`, `listings.ts` and `properties.index.tsx` (inside a server function), and nothing imports the browser module. |
| 1.3 | No raw secrets committed in source or this checklist | `git ls-files`, key-pattern search, history search for the real values | pass | `.env.example` is the only env file tracked, `.env.local` is ignored, 0 key-shaped strings are in tracked files, and the real key values appear in 0 tracked files and 0 commits in all history. |
| 1.4 | `.env.example` documents required vars without real values | Compared to `docs/env-var-checklist.md` | pass | The same 4 names in both (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`), and every value is a `your-...` placeholder. |
| 1.5 | The built client files contain no secret or server-only code | Searched `.output/public` after `npm run build` | pass | 0 files contain the key value, `SUPABASE_SERVICE_ROLE_KEY`, `createAdminSupabaseClient`, `createServerSupabaseClient`, `service_role` or `loadSponsorProperties`. |
| 1.6 | The hosting settings do not hold the service-role key | Isaac's list of the Vercel Environment Variables, pasted on 2026-12-06 (not seen by the agent directly) | pass | The list held exactly four variables, all scoped to Production: `EMBEDDING_API_KEY` (secret), `SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL` (config) and nothing else. **`SUPABASE_SERVICE_ROLE_KEY` is not present.** The Preview and Development scopes were not listed, so they were not checked. |

**Section result:** pass

---

## 2. Login and session-aware routing

| # | Check | How you verified | Status | Notes |
|---|--------|------------------|--------|-------|
| 2.1 | Unauthenticated visit to dashboard (or properties) redirects or blocks access | Raw requests and a logged-out browser | pass | `/dashboard`, `/dashboard/properties`, `/dashboard/properties/new`, `/dashboard/listings` and `/dashboard/listings/new` each returned 307 to `/login`, and the browser ended on `/login`. |
| 2.2 | Valid sponsor credentials reach an authenticated dashboard session | Signed in through `src/routes/login.tsx` | pass | The sign-in landed on `/dashboard` with the account email in the header. |
| 2.3 | Invalid credentials do not grant dashboard access | Tried a wrong password | pass | The page showed "Invalid login credentials", stayed on `/login`, set 0 session cookies, and `/dashboard` still redirected. |
| 2.4 | Logout clears session; protected routes no longer load data as that user | Clicked Sign out, retried the properties page | pass | Sign out landed on `/login`, 0 session cookies were left, and `/dashboard/properties` redirected again. |
| 2.5 | A session cookie copied before logout is useless after logout | Saved the cookie value, signed out, replayed it | pass | The replay returned 307 to `/login` and no data, so sign-out ends the session on the server and not just in the browser. |
| 2.6 | The session cookie cannot be read by page scripts | Inspected cookie flags, `document.cookie` and storage | pass | HttpOnly and SameSite=Lax were set, the cookie was absent from `document.cookie`, and there were no tokens in local or session storage. The Secure flag is set only in production, so it was not observable over http. |
| 2.7 | A forged cookie value is rejected | Sent made-up session cookie values | pass | `/dashboard/properties` redirected to `/login`, and `/login` stayed at 200 with no bounce back to the dashboard. |

**Section result:** pass

---

## 3. Property list isolation (RLS)

| # | Check | How you verified | Status | Notes |
|---|--------|------------------|--------|-------|
| 3.1 | Signed-in sponsor sees the list UI from `src/routes/dashboard/properties.index.tsx` | Opened `/dashboard/properties` after login | pass | The page rendered the "Your properties" heading and list. (The route is now a layout plus an index file; the list lives in `properties.index.tsx`.) |
| 3.2 | List shows only rows owned by the current sponsor | Compared the list to the seeded data | pass | Sponsor A saw exactly the 1 listing A owns. |
| 3.3 | Empty state is safe | Signed in as a new sponsor | pass | The page showed "No properties yet", no error alert, and nothing from anyone else. |

**Section result:** pass

---

## 4. Property create under RLS

| # | Check | How you verified | Status | Notes |
|---|--------|------------------|--------|-------|
| 4.1 | The create route (`src/routes/dashboard/properties.new.tsx`) requires an authenticated session | Opened it logged out and logged in | pass | Logged out it redirected to `/login`; logged in it showed the form, which has no owner, sponsor or user field. |
| 4.2 | A successful create inserts a row owned by the current sponsor | Created one property through the form, then queried Postgres | pass | The row in Postgres has owner = sponsor A and appears on A's list. |
| 4.3 | A create failure does not expose secrets or database internals | Submitted an empty form, then failed the network call | pass | Messages were "Fix the highlighted fields..." and "Could not reach the server...", with no key, policy, SQL or stack text in the messages or main content, no key-shaped text anywhere on the page, and no row written. |

**Section result:** pass

---

## 5. Cross-sponsor access attempt

| # | Check | How you verified | Status | Notes |
|---|--------|------------------|--------|-------|
| 5.1 | Sponsor B cannot list Sponsor A's properties in the UI | Signed in as B and compared | pass | B's properties page showed the empty state and B's card view showed no cards, and neither of A's titles appears anywhere in B's page HTML. |
| 5.2 | Direct read, insert, update, take-over and delete of another sponsor's row are denied by RLS | Called the table directly with B's token and the public key | pass | Reading everything returned 0 rows, reading A's id returned 0, inserting a row naming A as owner got `42501`, update and taking ownership changed 0 rows, delete removed 0 rows, and A's row was unchanged. A signed-out select and insert both got `42501`. |
| 5.3 | The app's own update path (`updateListing`) refuses another sponsor's id | Not exercised in this pass | not-run | No screen calls it yet. The database-level checks in 5.2 cover the same rule, and the function returns the same "not found" answer for a missing id and someone else's id by design. |

**Section result:** pass (one row not-run)

---

## 6. Gaps found and fixes applied

| Gap (checklist #) | What was wrong | Fix applied (files) | Re-test status |
|-------------------|----------------|---------------------|----------------|
| None in the app | No code or policy was changed, because every check passed against the app. | none | pass |
| 4.3 (test only) | On the first run 4.3 failed because my test pattern matched the word "stack" inside "TanStack" in the page head, not because the app leaked anything. The messages and main content had 0 matches. | Tightened the test (full pattern on messages and main content, key-shaped patterns only for the whole page). No repo file changed. | pass |

---

## 7. Residual risks (honest leftovers)

- **A live cookie can still be misused until it expires or its owner signs out.** Row 2.5 shows a cookie from before sign-out stops working, but a cookie stolen from an infected device works in the meantime. Sign-out ends only this device's session.
- **No rate limiting or CSRF protection was added** to the sign-in functions beyond Supabase's own limits.
- **The Secure cookie flag is production-only** and was read from the code, not observed.
- **Tests ran on the dev server and in headless Edge only.** The production build was scanned but not driven, and no real phone, Safari or Firefox was used.
- **Real sign-up and the confirmation email were not scripted** (email confirmation is on). Isaac's manual sign-up on the live site earlier is the evidence for that path.
- **The live deployment was not tested while signed in** in this pass, and the hosting settings were not inspected in that pass. Row 1.6 was closed on 2026-12-06 from Isaac's Vercel variable list.
- **The test scripts are not saved in the repo** and there is no CI, so these checks are not repeatable by a teammate without rewriting them.
- **A route file imports the server module** (`properties.index.tsx`, inside a server function). That is safe and was confirmed by the bundle scan, but it depends on the framework's build guard staying in place.
- **The browser Supabase module is unused.** TanStack Start blocks importing it from routed code unless a config option is approved, so a future change that imports it will fail the build until that is decided.
- **Update and delete have no screens,** although the database allows a sponsor to change or delete only their own rows.

---

## 8. Stakeholder verdict

**Ready to show stakeholders?** yes

**Summary:** On 2026-12-03, against `main` at bdb653b, every required check passed on a live run with three accounts. A sponsor can sign in, sees only their own properties, and can create a property that Postgres records as theirs. A second sponsor sees none of the first sponsor's rows, including when calling the database directly with the public key, and a signed-out visitor is denied. Sign-out ends the session on the server, forged and stale cookies are rejected, and the session cookie is HttpOnly. The service-role key is not in the browser module, the built client files, the tracked files or the git history. One row is not-run (the app-level update path, 5.3). The other, the hosting settings (1.6), was closed on 2026-12-06. The residual risks above are accepted for this stage.

**Sign-off:** Isaac B, 2026-12-03. Row 1.6, which was pending his confirmation, was confirmed on 2026-12-06 (the service-role key is not in Vercel).
