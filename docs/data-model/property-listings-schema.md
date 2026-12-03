# Property Listings: Data Model and Auth Boundaries

**Date:** 2026-12-02
**Audience:** anyone writing or reviewing the migration step, including beginners.
**Status:** design only. This file contains no SQL; the migration step writes it and must match this document.
**Inputs:** [sponsor-auth-and-listings-brief.md](../requirements/sponsor-auth-and-listings-brief.md) and [supabase-env-checklist.md](../setup/supabase-env-checklist.md). If this file ever disagrees with the brief, stop and reconcile them.

## 1. What a sponsor must be able to do, and what must not exist

Notes taken from the two source documents:

- **Sponsor capabilities this sprint:** sign up and sign in, **create** a listing, and **view their own** listings. A sponsor never sees another sponsor's listing. (Brief sections 3 and 6.)
- **Secrets:** the Supabase service-role (secret) key is server-only and never appears in client code or git. The URL and the anon/publishable key are the only public values. (Brief section 7, checklist.)
- **No mock data in the browser for listings:** the pages built this sprint read listings from Postgres, not from `src/fixtures/`. The investor dashboard home stays mock and is not part of this.
- **Out of scope:** editing and deleting listings, admin roles, payments, uploads, search. (Brief section 4.)

## 2. Entity: `property_listings`

One row is one property listing owned by one sponsor. The columns reuse the names and values from the existing `InvestorListing` type (`src/types/`) so the app and the database agree. Database column names use `snake_case`; the type's names are `camelCase`.

| Column | Postgres type | Required? | Notes (and matching `InvestorListing` field) |
| --- | --- | --- | --- |
| `id` | `uuid` | yes | Primary key. Default `gen_random_uuid()`. Set by the database, never by the client (`id`) |
| `owner_id` | `uuid` | yes | The sponsor. References `auth.users(id)`. Default `auth.uid()` (see section 3) |
| `title` | `text` | yes | Short headline (`title`) |
| `summary` | `text` | no | Longer plain-text description (`summary`) |
| `property_type` | `text` | yes | One of `multifamily`, `office`, `retail`, `industrial`, `mixed_use`, `land` (`propertyType`) |
| `street` | `text` | yes | Street address (`address.street`) |
| `unit` | `text` | no | Suite or unit (`address.unit`) |
| `city` | `text` | yes | (`address.city`) |
| `region` | `text` | no | State or province (`address.region`) |
| `postal_code` | `text` | no | (`address.postalCode`) |
| `country` | `text` | yes | Default `'US'` (`address.country`) |
| `asking_price` | `numeric(14,2)` | no | Must be 0 or more when present. Optional because metrics can be missing early in a deal (`financialSummary.askingPrice`) |
| `currency` | `text` | yes | One of `USD`, `CAD`, `EUR`, `GBP`. Default `'USD'` (`financialSummary.currency`) |
| `status` | `text` | yes | One of `draft`, `published`, `under_offer`, `sold`, `archived`. Default `'draft'` (`status`) |
| `created_at` | `timestamptz` | yes | Default `now()`. Set once, never changed (`createdAt`) |
| `updated_at` | `timestamptz` | yes | Default `now()`. A database trigger refreshes it on every update (`updatedAt`) |

**Rules the database itself enforces** (so a bad value is rejected even if the app has a bug): `asking_price` is 0 or more; `property_type`, `currency` and `status` must be one of the listed values (check constraints on text, which matches the existing union types and is easier to change than a Postgres enum); `title` and `street` must not be empty text.

**Indexes:** the primary key on `id`, and an index on `owner_id` because every query filters on it. An index on `status` is optional and can wait.

**Deliberately not stored this sprint:** `contacts`, `primaryContactId`, `ownership`, `closedAt`, `projectedIrrPercent` and `capRatePercent`. See section 8; the brief only requires that every listing has an owner.

## 3. Ownership

- Every row has an `owner_id` pointing at the sponsor's row in Supabase Auth (`auth.users`). The column is required.
- **Default and check:** `owner_id` defaults to the signed-in user (`auth.uid()`), so the app does not have to send it. The insert policy (section 4) also requires `owner_id = auth.uid()`, so a client that sends someone else's id is rejected.
- **When the sponsor's account is deleted:** their listings are deleted with it (`ON DELETE CASCADE`). This is a decision, not a default: it is the simplest rule for a sprint with hard deletes, and the cost is that removing an account removes its data. Revisit if soft-delete or retention is needed.
- `owner_id` never changes after insert. Reassigning a listing to another sponsor is not a feature.

## 4. Row Level Security (RLS), in plain language

Row Level Security means the database itself checks every request and only returns or accepts the rows the signed-in user is allowed to touch. It is what makes it safe for the browser to hold the public key.

**Switch RLS on for `property_listings`.** With RLS on and no policy for an action, that action is denied. All policies below apply to the `authenticated` role (signed-in users) only. The `anon` role (not signed in) gets no policy and therefore no access.

| Action | Policy this sprint | Plain-language rule |
| --- | --- | --- |
| **SELECT** | Create | A signed-in sponsor can read a row only when `owner_id` equals their own user id |
| **INSERT** | Create | A signed-in sponsor can add a row only when `owner_id` equals their own user id. This is a `WITH CHECK` rule on the new row |
| **UPDATE** | Create | A signed-in sponsor can change a row only when `owner_id` equals their own user id (`USING`, on the old row) **and** the changed row is still theirs (`WITH CHECK`), so a row cannot be handed to someone else |
| **DELETE** | Create | A signed-in sponsor can delete a row only when `owner_id` equals their own user id |

**Decision (2026-12-02, migration step):** all four own-row policies are created now. The first draft of this document left UPDATE and DELETE without policies, because the brief puts editing and deleting out of scope. The migration step asks for all four, and own-row policies are the least-privilege way to allow them. **No editing or deleting screens are built this sprint;** the database simply does not stand in the way later. Every policy is limited to the owner, so none opens the table to anyone else.

Further rules:
- **No world-readable policy.** Do not add a rule that lets anyone read published listings unless the brief is changed to ask for it. Investors seeing sponsor listings is out of scope.
- **Policies decide, filters don't.** The app may also filter by owner for convenience, but the database rule is what protects the data.
- **The service-role key bypasses all of this.** It is never used for a sponsor's normal reads and writes.

## 5. Server versus browser: what runs where

"As the user" means the server creates its Supabase client with the public key plus the signed-in user's session, so RLS still applies. It does not mean the service-role key.

| Operation | Runs where | Client and key | Notes |
| --- | --- | --- | --- |
| Sign up, sign in, sign out | Browser, with Supabase Auth | Public URL and anon key | No service-role key. How the session reaches the server (for example cookies) is decided in the auth step |
| Check the session before showing `/dashboard` | Server (the layout route's `beforeLoad`) | As the user | Redirect to sign-in when there is no valid session |
| List my listings | Server function called from a loader | As the user (RLS applies) | Returns only the signed-in sponsor's rows |
| Create a listing | Server function | As the user | Validates the fields on the server. Does not accept an `owner_id` from the form; the database fills it from the session |
| Update, delete | **Not built this sprint** (no screens) | As the user, when added | The own-row policies already exist, so no migration is needed to add them |
| Admin or maintenance jobs | Out of scope | Service-role, server only | Nothing this sprint needs the service-role key |

**Rules:**
- The service-role key is read only in server code, never at module scope in a file the browser loads, and never in a `VITE_` variable. The checklist's scan of the built output stays in force.
- No listing pages read from `src/fixtures/`. Those fixtures stay for the investor dashboard home only.
- No operation this sprint uses the service-role key. If one seems to need it, stop and revisit the design.

## 6. Out of scope (for this design)

Images and files, search and pgvector, editing and deleting screens, shared or multi-sponsor ownership, organizations and teams, investor access to listings, admin roles, and soft-delete.

## 7. Checks the migration step must meet

- [ ] The table `property_listings` has exactly the columns, types, defaults and checks in section 2.
- [ ] `owner_id` is required and references `auth.users(id)` with `ON DELETE CASCADE`.
- [ ] RLS is switched on, with exactly four policies, one per action, all for `authenticated` only: own-row SELECT, own-row INSERT (`WITH CHECK`), own-row UPDATE (`USING` and `WITH CHECK`) and own-row DELETE.
- [ ] No policy grants access to `anon` or to other sponsors' rows, and none uses `USING (true)`. `anon` has no table privileges.
- [ ] A trigger keeps `updated_at` current.
- [ ] The SQL lives in a recorded migration file, not in clicks in the dashboard that nobody can replay.
- [ ] Test with two sponsor accounts: each sees only their own rows, and inserting a row with the other sponsor's `owner_id` is rejected.

## 8. Open questions

1. **Contacts and ownership.** `InvestorListing` requires contacts for published listings, and this sprint does not store them. Showing a stored listing through the existing component types will need either an adapter that fills those parts in, or a later migration that adds them. Decide before the listings UI step.
2. **Minimum fields on the create form.** This design requires `title`, `property_type`, `street`, `city`, `country`, `currency` and `status`, and makes the rest optional. Confirm that is acceptable to sponsors.
3. **Email confirmation** (also open in the brief). It changes how a new sponsor is demonstrated, not the table.
4. **Hard delete versus soft delete,** for when deleting is added.
5. **How the session reaches server functions.** This belongs to the auth step but affects the "as the user" client in section 5.
