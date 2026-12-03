# Sprint 4 Handoff: Sponsor Sign-In and Postgres Property Listings

**Project:** PREIshare dashboard
**Sprint:** 4, Supabase sign-in and database
**Audience:** PREIshare sponsors (sections 1, 2, 5 and 7 are written for you) and the next-sprint developer (everything else)
**Status date:** 2026-12-02
**Verification:** 21 of 21 rows PASS in [sprint4-auth-listings-checklist.md](../verification/sprint4-auth-listings-checklist.md)

## At a glance

- A sponsor can **sign up, sign in and sign out**, and the dashboard is closed to anyone who is not signed in.
- A signed-in sponsor can **add property listings and see them again**. They are stored in a PostgreSQL database, not in the page.
- **Each sponsor sees only their own listings.** This was tested with two accounts, including direct calls to the database that skip the app.
- **No secret key is in the downloaded app or in git.** This was checked in the built files and in the full commit history.
- Not built yet: editing or deleting a listing on screen, approvals, search, and richer listing details. See sections 5 and 6.

## 1. The client story, in one paragraph

PREIshare sponsors need a secure way to sign in and manage **real** property listings stored in Postgres, not sample data in the browser, while secret keys stay on the server and never reach the browser. (From [sponsor-auth-and-listings-brief.md](../requirements/sponsor-auth-and-listings-brief.md).)

## 2. Delivered, mapped to the client story

"Row Level Security" (RLS) means the database itself checks every request and only returns or accepts the rows the signed-in user owns, so protection does not depend on the app behaving correctly.

| Client need | Delivered? | What exists | Evidence (checklist rows) |
| --- | --- | --- | --- |
| Secure sponsor login | **Yes** | Email and password sign-up, sign-in and sign-out (`src/routes/auth/login.tsx`, `signup.tsx`, `src/lib/auth/session.ts`). The login session is kept in a cookie that page scripts cannot read. `/dashboard` and every page under it redirect signed-out visitors to the login page (`src/routes/dashboard/route.tsx`). | 2.1 to 2.4 |
| Real listings in Postgres (create, read, display) | **Yes, for create and view** | A `property_listings` table, and server functions to list, create and update a sponsor's listings (`src/server/listings.ts`, with validation in `src/lib/listings/schema.ts`). Screens to list and add listings (`src/routes/dashboard/listings/`). A listing created in the form was found in Postgres, with the right owner. | 3.1 to 3.4 |
| Each sponsor sees only their own rows (RLS) | **Yes** | Four own-row policies (read, add, change, delete) in `supabase/migrations/20250321000000_sponsors_properties_rls.sql`, explained in [rls-policy-review.md](../data-model/rls-policy-review.md). Signed-out access to the table is removed entirely. | 1.1 to 1.4, 4.1 to 4.4 |
| Secrets kept out of the client bundle | **Yes** | Only the project URL and the public anon key are exposed to the browser (names beginning `VITE_`). The service-role key exists only in server code and is not used by any current feature. `.env.example` holds placeholders only, and the real `.env.local` is ignored by git. | 5.1 to 5.5 |

**Gaps against the original request:** there is no screen to edit or delete a listing (the server function to update exists, and the database already allows a sponsor to change or delete only their own rows). Listing details are the minimum set. Everything else in the brief's success criteria was verified. Section 5 lists the limits in full.

## 3. Architecture decisions

Short and settled, so the next sprint does not reopen them.

- **Sign-in runs on the server.** Sign-up, sign-in and sign-out are server functions. The browser never holds the login session, so a script on the page cannot steal it. (Decided during build; it differs from the common "sign in from the browser" pattern.)
- **Two server clients, kept apart.** `src/lib/supabase.server.ts` has a normal client that acts as the signed-in user, so RLS applies, and a separate admin client that uses the service-role key and bypasses RLS. Nothing uses the admin client yet. `src/lib/supabase.client.ts` (public URL and anon key only) is not used by any current screen.
- **The database is the security boundary.** The page redirect is for a good experience, and RLS is what protects the data. Ownership (`owner_id`) is set from the verified session on the server, and the validation code has no owner field, so a request cannot choose or change it.
- **The table follows the existing listing type.** Columns, property types, currencies and the five statuses (draft, published, under offer, sold, archived) match `src/types/` and are written out in [property-listings-schema.md](../data-model/property-listings-schema.md). Listing contacts and ownership are **not** stored yet.
- **Update and delete are allowed by the database but not built on screen.** The design document first left them out; the migration step added own-row policies for them. This is recorded in the schema document.
- **Sponsors use the existing `/dashboard` area.** The investor home on that dashboard is still sample data.
- **Validation is hand-written.** No validation library was added.
- **Environment names:** public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; server-only `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_URL`. Real values are never committed. See [supabase-env-checklist.md](../setup/supabase-env-checklist.md).

## 4. How to run locally

You need Node.js 20.19 or newer (or 22.12 or newer), and a Supabase project. Do not paste real keys into chat, documents or commits.

1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`, then replace the four placeholders with your own values from Supabase (Project Settings, then API). The service-role key is not needed by any current feature, but if you add it, keep it server-only and never prefix it with `VITE_`.
3. Create the table once per Supabase project: in the Supabase **SQL Editor**, paste and run `supabase/migrations/20250321000000_sponsors_properties_rls.sql`. Then confirm in Table Editor that `property_listings` shows RLS enabled and in Authentication, then Policies, that four policies exist.
4. Start the app: `npm run dev`, then open http://localhost:3000.
5. Create a test sponsor. Email confirmation is **on**, so either sign up at `/auth/signup` and confirm by email, or add a user in Supabase under Authentication, then Users, with Auto Confirm ticked.
6. Sign in at `/auth/login`, open **Listings**, click **Add listing**, fill in title, property type, street and city, and create it. It should appear on the list and still be there after a refresh.
7. Optional isolation check: sign in as a second user in a private window and confirm the first user's listing is not shown.

For the deployed site, the same variable names must be set in the host's settings (Vercel), the site must be redeployed after any change to them, and Supabase's Site URL and Redirect URLs (Authentication, then URL Configuration) must point at the deployed address so confirmation emails link correctly.

Repository checks: `npm run typecheck` should exit 0, `npm run typecheck:errors` should report exactly 9 intentional errors, and `npm run build` should exit 0.

## 5. Known limitations

Taken from the verification checklist and the work itself. Nothing here is hidden behind "done".

**Product gaps**
- **No edit or delete screen** for listings, although the database permits them for a sponsor's own rows.
- **Minimal listing details.** No images, documents, contacts or ownership records, and no financial metrics beyond the asking price.
- **No approvals.** A sponsor can set any of the five statuses themselves.
- **No password reset screen** and no profile or account page.
- **Email confirmation is on**, so every new sponsor must confirm by email. Email wording and branding were not reviewed.
- **Sponsors only see their own listings.** Investors and other sponsors cannot see anyone else's, including published ones. That is by design this sprint, and it is a decision for section 7.
- **The investor home on `/dashboard` is still sample data.** The Portfolio, Deals and Profile pages from Sprint 3 were removed to meet a route requirement and are saved at the git tag `sprint3-shell`.
- **Deleting a sponsor's account deletes their listings** (a deliberate rule in the data model).

**Verification gaps**
- **Scripted, not hands-on.** The two-account test was run by a script in headless Edge. Isaac did the Supabase dashboard checks (rows 1.2 and 1.3) and a manual sign-up, sign-in and sign-out on the live site (row 2.1). A real phone, Safari and Firefox have not been tried.
- **The test accounts were created through the admin API,** because a script cannot confirm an email. A real sign-up was covered by Isaac's manual check only.
- **The live site's listings pages were not tested while signed in.** Signed-out requests to them were checked and redirect to login.
- **The test scripts are not saved in the repo,** and the project has no automated tests, lint or CI. The three manual checks (typecheck, the 9-error check, build) are the only gates.

**The browser Supabase module is unused for now**
- `src/lib/supabase.client.ts` cannot be imported from routed code yet. TanStack Start denies `*.client.*` imports in the server build, and route components render on the server too, so any import, even a dynamic one, fails `npm run build`. Using it needs `importProtection.server.excludeFiles` in `vite.config.ts`, which is on the do-not-edit list and needs sign-off. That option was tested and works. Sign-in does not need it, because it runs in server functions.

**Hardening not done**
- No rate limiting or CSRF protection was added to the sign-in functions beyond what Supabase itself does.
- `@tanstack/*` dependencies are set to `"latest"` in `package.json`, and `npm audit` reports warnings that were not investigated.

## 6. Recommended next-sprint work

Pick one theme with stakeholders. Each builds on the current sign-in, database table and RLS, and none should replace them or move a secret into the browser.

1. **Richer listing fields and edit or delete screens.**
   - *What:* add the edit and delete screens (the update function and database policies already exist), then add details such as contacts, ownership, financial metrics and images.
   - *Builds on:* the `property_listings` table, `src/lib/listings/schema.ts` and the own-row policies. New columns arrive as new migration files, not edits to the existing one.
   - *Watch:* the existing `InvestorListing` type requires contacts for published listings, and this sprint does not store them (open question in the schema document).

2. **Approvals workflow.**
   - *What:* draft, submitted, approved or rejected states, and who may move a listing between them.
   - *Builds on:* the existing `status` column and the session check. It needs a reviewer role, which means **new RLS policies**, not the service-role key as a shortcut.
   - *Watch:* today a sponsor can set any status on their own listing, so approval cannot be trusted until that is restricted in the database.

3. **pgvector search.**
   - *What:* embeddings and similarity search over listings.
   - *Builds on:* real listing data in Postgres, which now exists, and RLS so search results still respect ownership.
   - *Watch:* decide first whether search covers only a sponsor's own listings or also others' (which needs a visibility decision from section 7). The brief explicitly kept search out of Sprint 4.

**Housekeeping worth doing alongside any of these:** save the two-account test as repeatable automated tests, add a CI run of typecheck and build, pin the `"latest"` dependencies, and add a password reset screen.

## 7. Open questions for stakeholders

- Should **published listings be visible** to investors or to other sponsors, and if so, which fields?
- Who may **create** listings versus only view them? Today any confirmed sponsor can create.
- Should a sponsor be able to set a listing to **published** or **sold** themselves, or only after approval?
- Do you want **email confirmation** to stay on, and who owns the email wording?
- **Delete behavior:** permanent delete or keep a record (soft delete)?
- Are **multiple users per sponsor organization** needed? Today one account owns its own listings.
- Preferred next theme: richer fields, approvals or search?

## 8. Source artifacts

- Requirements: [sponsor-auth-and-listings-brief.md](../requirements/sponsor-auth-and-listings-brief.md)
- Verification: [sprint4-auth-listings-checklist.md](../verification/sprint4-auth-listings-checklist.md)
- Data model: [property-listings-schema.md](../data-model/property-listings-schema.md)
- Policy review and apply steps: [rls-policy-review.md](../data-model/rls-policy-review.md)
- Environment setup: [supabase-env-checklist.md](../setup/supabase-env-checklist.md)
- Earlier Sprint 3 handoff for the dashboard shell: [stakeholder-handoff-dashboard.md](../stakeholder-handoff-dashboard.md)
