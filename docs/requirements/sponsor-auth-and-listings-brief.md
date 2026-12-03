# Sponsor Auth and Property Listings: Requirements Brief (Sprint 4)

**Date:** 2026-11-29
**Audience:** the people and coding agents who will build this sprint, including beginners to TanStack Start, React and TypeScript.
**Status:** requirements only. This file contains no SQL, no environment files and no login components. Later steps design the data model, set up Supabase and build the screens from this contract.

**How to use this file:** if a proposal, prompt or agent output adds something that is not in "In scope", compare it to "Out of scope" and say no unless the scope is changed here on purpose.

## 1. Client story (in our words)

PREIshare **sponsors** (the people who put property deals on the platform) need to **sign in securely** and manage **real property listings stored in a PostgreSQL database**, not the sample data the app shows today. Anything secret, such as the database's admin key, must stay on the server and must never be sent to the browser.

## 2. Actors

| Actor | What they need | Can do this sprint |
| --- | --- | --- |
| **Sponsor** | A private place to manage their own listings | Sign up, sign in, sign out, create a listing, view their own listings |
| **Unauthenticated visitor** | To find the way in | See the public starter pages (`/`, `/about`) and the sign-in and sign-up pages. Cannot see any listing data or the protected dashboard |
| **The server** (not a person) | To be the only place that holds secrets and checks who is asking | Verifies the session on every protected request, and reads and writes the database with the right level of access |
| **Investor** (exists today in the app, not a goal this sprint) | The existing investor dashboard shell | Nothing new. See open question 1 |

## 3. Goals for this sprint

1. A sponsor can register and sign in with email and password (Supabase Auth).
2. Any page that shows listings requires a valid session. A signed-out visitor is sent to sign in.
3. Property listings are stored in Postgres. The app no longer relies on a hard-coded array for the pages built this sprint.
4. A sponsor can create a listing and see it again after refreshing the page.
5. A sponsor sees only the listings that belong to them.
6. Secrets and privileged access stay on the server. Only the values designed to be public are allowed in client code.

## 4. In scope and out of scope

### In scope

- Sign-up, sign-in and sign-out for sponsors using Supabase email and password.
- A way to tell whether the current request has a signed-in sponsor, checked on the server.
- A protected area for listings, using the existing `/dashboard` layout route as the place to guard.
- A listings table in Postgres with an owner for each listing.
- Create a listing, and list the signed-in sponsor's listings.
- Rules in the database so one sponsor cannot read another's listings (row-level security).
- Separating public configuration from server-only secrets, and documenting the variable names in an example file without real values.

### Out of scope (later)

- Payments, subscriptions and e-signature.
- Document uploads and file storage.
- Admin roles, an admin dashboard, and approving or moderating listings.
- Editing and deleting listings in the app (create and read only this sprint, unless this brief is changed). The database allows a sponsor to edit or delete only their own rows, so adding the screens later needs no database change.
- Social login providers, magic links, password-reset polish and multi-factor authentication.
- Investor sign-in, and anything that connects investors to sponsor listings.
- Search, pgvector and any AI features.
- Organizations or teams (one sponsor account owns its own listings), and a custom production domain.
- Changing the investor dashboard's mock data. It stays mock.

## 5. Current observations (what exists in the repo today)

Taken from the real project at commit d480f96, not assumed.

- **Stack:** TanStack Start with React 19 and TypeScript, built with Vite and deployed on Vercel (`docs/vercel-hobby-setup.md`). Package manager is npm.
- **Routes** (`src/routes/`): `/` and `/about` (the starter pages, under the `_site` layout), and `/dashboard` (a layout in `dashboard/route.tsx` plus a home page in `dashboard/index.tsx`). No sign-in, sign-up or listings routes exist.
- **Dashboard content:** the home page shows investor-style numbers and an activity list. All of it is mock data labeled "Mock data", imported from `src/fixtures/`.
- **Listings today are mock only.** `src/fixtures/sample-investor-listings.ts` holds five hard-coded sample listings, one per status (draft, published, under offer, sold, archived). Nothing reads from a database.
- **A listing shape already exists.** `src/types/investor-listing.ts` defines `InvestorListing` (title, summary, property type, address, optional financial summary, contacts, ownership, status, timestamps). It has **no owner field**: nothing says which sponsor a listing belongs to. Statuses are `draft`, `published`, `under_offer`, `sold`, `archived`.
- **Auth today: none.** `src/lib/user.ts` has an unused `getUser()` stub that always returns `null`. No session, cookie or guard code exists. The dashboard is public.
- **No Supabase or Postgres code.** There is no Supabase package in `package.json`, no client helper, no migrations and no `supabase/` folder.
- **No server-side data code yet.** No loaders, `beforeLoad` guards or server functions exist. The routes only render.
- **Environment files:** none are committed. `.gitignore` ignores `.env` and `*.local` files. It does not ignore other patterns such as `.env.production`. Vercel holds environment variables in its dashboard, not in git (`docs/vercel-hobby-setup.md`).
- **Checks available:** `npm run typecheck`, `npm run typecheck:errors` (exactly 9 intentional errors) and `npm run build`. There is no test script, lint script or CI.
- **Gaps this sprint closes:** sign-up and sign-in, a session-aware guard on the dashboard, Postgres-backed create and list for listings, an owner on each listing, and the separation of public and secret configuration.

## 6. Success criteria

Each item can be checked by a person using the running app or by inspecting the repo.

- [ ] **Sign-up and sign-in:** a new sponsor signs up with an email and password, signs in, and lands on the protected dashboard. Signing out returns them to a public page.
- [ ] **Protection:** when signed out, opening `/dashboard` (and any listings page) redirects to sign-in. No listing data is in the page the server returns.
- [ ] **Persistence:** a sponsor creates a listing, refreshes the page, and the listing is still there. It is visible in the Postgres table.
- [ ] **Ownership:** with two sponsor accounts, each sees only their own listings. Switching accounts never shows the other's listing, including when a listing's id is typed into the address bar. This is enforced in the database, not only by hiding rows in the page.
- [ ] **No secrets in the client:** the Supabase service-role key (and any other privileged secret) does not appear in the built client files or in any committed file. Check by searching the built output and the git history for the key's value.
- [ ] **No committed secrets or env files:** no real `.env` file is committed, and an `.env.example` lists every required variable name with placeholder values only.
- [ ] **Existing checks still pass:** `npm run typecheck` and `npm run build` exit 0, and `typecheck:errors` still reports exactly 9 errors.
- [ ] **Scope held:** nothing from "Out of scope" was built.

## 7. Server-only boundary

### Must never reach the browser

- The Supabase **service-role key**, which bypasses row-level security.
- Any other privileged secret: a direct database connection string or password, a JWT signing secret, or any key used for administration.
- Any value that lets code act on behalf of another user.

### Allowed in client code (public by design)

- The Supabase project URL.
- The **anon / publishable key**. It is not a secret, but it is only safe because row-level security is on. It must never be treated as a bypass.

### Rules for how to keep it that way

- Server-only values are read in server code (server functions, loaders that call them, request handlers), never at module scope in a file the browser loads.
- Only variables prefixed `VITE_` are exposed to the browser by this build tool. A secret must never use that prefix.
- Reads and writes that depend on who the user is, or that use privileged access, run on the server and return only the data the sponsor may see.
- Real values live in the host's settings (Vercel dashboard) and in a local, ignored env file. Only variable names appear in the repo, in `.env.example`.

## 8. Open questions

1. **Sponsor versus investor. Decided (2026-11-29): the sponsor uses the existing `/dashboard` layout as the guarded area.** The investor home stays mock. Revisit if sponsor and investor areas need to separate later.
2. **Where the owner lives.** `InvestorListing` has no owner. The data model step must decide how a listing records its sponsor, and how much of the existing listing shape (contacts, ownership, financial summary) is stored this sprint. This brief only requires that every listing has an owner.
3. **Email confirmation.** Does a new sponsor have to confirm their email before signing in? This affects the sign-up flow and how it is demonstrated.
4. **Minimum listing fields.** Which fields must a sponsor enter to create a listing this sprint? A smaller set than the full `InvestorListing` is acceptable if the rest stays empty or optional.

## 9. Notes for later prompts

- Quote or attach this file to every implementation prompt as scope control.
- Work in small milestones, reviewing each: Supabase project and keys, data model and security rules, server-side session handling, auth routes, listings create and list, then handoff.
- Use TanStack Start server functions, called from route loaders, for data that needs the session or privileged access.
- Reject output that adds an out-of-scope feature, exposes a secret, or reads listings through a client-side shortcut that skips the database's rules.
- The handoff step should map its deliverables back to the goals in section 3 and the criteria in section 6.
