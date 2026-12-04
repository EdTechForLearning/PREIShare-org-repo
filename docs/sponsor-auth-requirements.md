# PREIshare Sponsor Auth and Property Listings: Security Requirements

**Date:** 2026-12-02
**Audience:** anyone planning, building or testing sponsor sign-in and listings, including beginners.
**Status of this file:** the security contract. Later steps and the verification checklist point back here. If a proposal or an agent's output breaks a rule below, the answer is no until this file is changed on purpose.

Related documents: the product-scope brief [requirements/sponsor-auth-and-listings-brief.md](requirements/sponsor-auth-and-listings-brief.md), the table design [data-model/property-listings-schema.md](data-model/property-listings-schema.md), the environment checklist [setup/supabase-env-checklist.md](setup/supabase-env-checklist.md), and the test record [verification/sprint4-auth-listings-checklist.md](verification/sprint4-auth-listings-checklist.md).

## 1. Context

PREIshare sponsors need a dashboard where they can **sign in**, **see the property listings they manage**, and **add new properties**. The data lives in PostgreSQL through Supabase. Three promises sit above everything else:

1. A sponsor sees and changes **only their own** listings.
2. Nobody who is not signed in can read or write listings.
3. **Secret keys never reach the browser** or git.

"Row Level Security" (RLS) means the database itself checks every request and only returns or accepts the rows the signed-in user owns. It is the main protection here, because the browser talks to a database whose address and public key are visible to everyone.

## 2. Actors

| Actor | Description | Signed in? | Can do |
| --- | --- | --- | --- |
| Anonymous visitor | Anyone not logged in | No | Open the public pages (`/`, `/about`) and the sign-in and sign-up pages. Nothing else |
| Sponsor | A partner who manages their own listings | Yes, with a sponsor account | Sign out, view their own listings, add a listing |
| The server | Not a person: the code that checks the session and talks to the database | n/a | Verify who is asking, and use the public key plus the user's session for normal requests |
| Admin | An internal operator who might manage all sponsors later | n/a | **Out of scope.** No admin screens, roles or cross-sponsor access this sprint topic |

## 3. User stories (in scope)

1. As a **sponsor**, I can sign up and sign in with an email and a password, so the app knows who I am.
2. As a **sponsor**, I can see a list of **only my** properties after signing in.
3. As a **sponsor**, I can create a property, and it is owned by my account without me having to say so.
4. As a **sponsor**, I can sign out, and afterwards the protected pages no longer load for me.
5. As an **anonymous visitor**, I can reach the sign-in page, but I cannot open the dashboard or change any listing.

## 4. Non-goals (out of scope)

- **Public write access:** anonymous create, update or delete of properties, in any form.
- **Putting the service-role (secret) key in browser code,** in any file the browser loads, or behind a `VITE_` name.
- A full **admin console** or moderation across sponsors.
- Social login, magic links, multi-factor authentication and password-reset screens.
- Editing and deleting listings **on screen**, approvals, images, search and payments. (The database allows a sponsor to edit or delete only their own rows, so adding screens later needs no database change.)
- Letting investors or other sponsors read someone else's listings.

## 5. Success criteria

Each item is checkable. "Checked by" names the row in [the verification checklist](verification/sprint4-auth-listings-checklist.md).

- [ ] A sponsor can sign in and land on a protected dashboard page (2.2).
- [ ] A signed-out request to `/dashboard`, `/dashboard/listings` or `/dashboard/listings/new` is redirected to the sign-in page, and the response contains no listing data (2.3).
- [ ] After signing out, the session cookie is gone and the protected pages no longer load (2.4).
- [ ] The listings page returns **only** rows owned by the signed-in sponsor; a second account sees none of the first account's rows (4.2, 4.4).
- [ ] A new listing is saved with the signed-in sponsor as owner, taken from the session and **not** from anything in the request (3.3).
- [ ] The database rejects a request that names another sponsor as owner, and changes or deletes none of another sponsor's rows, even when called directly with the public key and a valid session (4.3).
- [ ] A signed-out request made straight to the database with the public key is denied (1.2).
- [ ] Browser-exposed configuration uses only the project URL and the public anon key; the service-role key appears by name only in server code and documents, and its value appears in no tracked file, no git history and no built client file (5.3, 5.4, 5.5).
- [ ] No real `.env` file is committed, and `.env.example` holds placeholders only (5.1, 5.2).
- [ ] A listing's visibility is decided by Row Level Security, not only by hiding things in the page (1.2, 4.3).

## 6. Threat list

Each threat has a mitigation and a test. "Residual risk" says what is **not** covered, so the list is not a promise of perfect security.

| # | Threat | What goes wrong | Mitigation | How it is tested | Residual risk |
| --- | --- | --- | --- | --- | --- |
| T1 | Stolen or reused session cookie | An attacker acts as the sponsor | The session is kept in an HttpOnly cookie so page scripts cannot read it. The server verifies the session with Supabase on each protected request, so a made-up cookie is rejected. Sign-out clears the cookie. | Sign-out leaves 0 session cookies and the protected page redirects (checklist 2.4). The cookie flags (HttpOnly, SameSite=Lax) and the rejection of a forged cookie value were tested when sign-in was built and are not rows in the Sprint 4 checklist, so they were re-tested in [security-verification-checklist.md](security-verification-checklist.md) rows 2.5 to 2.7 (all pass) | A real cookie stolen by other means (for example from an infected device) works until it expires or the sponsor signs out. Sign-out ends this device's session only. There is no rate limiting or CSRF protection added beyond what Supabase does |
| T2 | Guessing another sponsor's property id | An attacker reads or edits someone else's listing by id | Row Level Security hides other sponsors' rows from reads, rejects writes that name another owner, and changes 0 rows on another sponsor's update or delete. The server also filters by owner. A missing listing and someone else's listing return the same answer, so ids cannot be probed. | Direct calls as User B with User A's listing id: select returns 0 rows, insert naming A as owner is rejected, update and delete change 0 rows (4.3) | The app has no per-listing page yet. If one is added, it must use the same owner-scoped queries and be re-tested |
| T3 | Leaked service-role key | An attacker bypasses RLS with full access | The key is read only in server code and is not used by any current feature. It never gets a `VITE_` name, never goes in git or screenshots, and the build output is scanned for it. If it is ever exposed, rotate it first. | Search of tracked files and full git history for the value, and a scan of the built client files (5.3, 5.5) | Anyone with access to the hosting settings or the developer's machine can read it. Keep it out of the hosting settings until a feature needs it |
| T4 | Security by hiding buttons | The page hides controls but the database still accepts the request | Rules are enforced in Postgres (RLS) and in the server functions, not only in React | The same direct-database calls as T2 (4.3) | None known for the current tables. Every new table needs its own policies |
| T5 | Signed-out access to the database | Anyone with the public key reads or writes listings | The signed-out role has no privileges on the listings table, and no policy for it | A direct select and insert with only the public key both get a permission-denied error (1.2) | Each new table must repeat the same lock-down |

## 7. Environment and secret hygiene notes

Requirements only. Names and purposes, never values. The setup steps are in [setup/supabase-env-checklist.md](setup/supabase-env-checklist.md).

| Variable | Public or server-only | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Public (safe in the browser) | The project address |
| `VITE_SUPABASE_ANON_KEY` | Public, and only safe because RLS is on | The key the app uses for normal requests |
| `SUPABASE_URL` | Not a secret (server-side name for the address) | The same address, for server code |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only secret** | Bypasses RLS. For future admin jobs only. No current feature uses it |

Rules:
- Only names beginning `VITE_` reach the browser in this app, so a secret must never begin with `VITE_`.
- The real values live in a git-ignored `.env.local` and in the hosting provider's settings. `.env.example` lists names with placeholders only.
- Do not write real key values, passwords or connection strings into any document, chat, screenshot or commit.
- A key that has been committed or shared must be treated as leaked, even after the file is deleted, because git history keeps it.

## 8. Decisions made and open questions

**Decided**
- **Login method:** email and password through Supabase Auth, with email confirmation on.
- **Sponsor profile:** there is **no separate sponsors table**. A listing's `owner_id` points straight at the sponsor's row in Supabase Auth (`auth.users`), and the dashboard is the existing `/dashboard` area.
- **Where the session lives:** a cookie the server reads and the page cannot, set by sign-in functions that run on the server.

**Still open**
- Should published listings ever be visible to investors or to other sponsors? (Today, no.)
- Who may create listings versus only view them? (Today, any confirmed sponsor can create.)
- Should sign-out end every device's session, not only the current one?
- Should sign-in and sign-up be rate limited beyond Supabase's own limits?

## 9. How later steps use this file

This file is the contract for the environment checklist, the data model and its RLS policies, the sign-in and dashboard routes, the listing functions and pages, and the verification checklist. When a requirement changes, change it here first.
