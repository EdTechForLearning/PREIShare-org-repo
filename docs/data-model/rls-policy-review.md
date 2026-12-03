# RLS policy review: property_listings

**Date:** 2026-12-02
**Audience:** anyone applying or reviewing the migration, including beginners.
**Reviewed against:** [property-listings-schema.md](property-listings-schema.md) and [sponsor-auth-and-listings-brief.md](../requirements/sponsor-auth-and-listings-brief.md).

## Migration file

- **Path:** `supabase/migrations/20250321000000_property_listings.sql`
- **What it creates:**
  - the `public.property_listings` table, with check rules on the columns;
  - an index on `owner_id`;
  - a trigger that refreshes `updated_at` on every update and keeps `created_at` fixed;
  - privileges: everything removed from `anon`, and `select, insert, update, delete` granted to `authenticated`;
  - Row Level Security switched on, with four own-row policies.
- **What it does not do:** it creates no other table, uses no service-role key, and adds no public read.

## How to apply

Use the Supabase dashboard (no extra tools needed):

1. Open your project in the Supabase dashboard.
2. In the left sidebar choose **SQL Editor**, then **New query**.
3. Paste the **entire** contents of `supabase/migrations/20250321000000_property_listings.sql`.
4. Click **Run**. Expect "Success. No rows returned". The script runs as one unit, so if it errors, nothing is created. Read the message, fix the SQL, and run again.
5. Open **Table Editor**, choose `property_listings`, and confirm the table exists and **RLS is enabled**. In **Authentication, then Policies**, confirm four policies are listed.

Do not run the migration twice: it uses plain `create`, so a second run fails with "already exists" instead of silently skipping. To start over on a test project, drop the table first (`drop table public.property_listings cascade;`) and run it again.

The Supabase command-line tool (`supabase db push`) can apply the same file, but this repo has not been set up for it (no `supabase/config.toml`, project not linked), so the dashboard is the path to use for now.

## Policies in plain language

All four apply to `authenticated` users (signed in) only. `anon` (not signed in) has no policy and no privileges. `auth.uid()` is the id of the signed-in user, read from their session token.

| Policy | Action | Who | Plain-language rule |
| --- | --- | --- | --- |
| `property_listings_select_own` | SELECT | authenticated | You can read a row only if its `owner_id` is you |
| `property_listings_insert_own` | INSERT | authenticated | You can add a row only if its `owner_id` is you (`WITH CHECK`). `owner_id` defaults to you, so the app does not send it |
| `property_listings_update_own` | UPDATE | authenticated | You can change a row only if it is yours now (`USING`) **and** is still yours afterwards (`WITH CHECK`), so you cannot hand a row to another sponsor |
| `property_listings_delete_own` | DELETE | authenticated | You can delete a row only if its `owner_id` is you |

## Alignment with the design doc

- **Columns, types, defaults and checks:** match section 2 of the design doc: 16 columns, `owner_id` references `auth.users(id)` with `ON DELETE CASCADE`, the five statuses, six property types and four currencies, `asking_price` 0 or more and optional, `title` and `street` not blank.
- **Ownership:** `owner_id` is required and defaults to `auth.uid()`. It cannot be changed to another user, because the update policy checks the new row too.
- **Indexes:** the `owner_id` index only. The optional `status` index was left out, as the design doc says it can wait.
- **Timestamps:** `updated_at` is refreshed by a trigger. The trigger also restores `created_at` on every update, which enforces "set once, never changed".
- **Decision that differs from the first design draft:** the design doc originally created no UPDATE or DELETE policy. This step asks for all four, so the design doc was updated to match (dated 2026-12-02). Both are own-row only; no editing or deleting screens are built this sprint.
- **Missing policies:** none. **Overly open grants:** none (see below).

## Grants and other risks to know about

| Item | Status | Why it matters |
| --- | --- | --- |
| `anon` privileges | Removed (`revoke all ... from public, anon`) | Supabase grants new tables to `anon` by default. Row Level Security would already block it, but removing the grant is a second lock |
| `authenticated` privileges | `select, insert, update, delete` | Needed for the policies to be useful. RLS limits it to the owner's rows |
| `USING (true)` or any open write policy | None | Checked by reading the file |
| Service-role key | Not used anywhere in the migration | It bypasses RLS. Keep it server-only (see the env checklist) |
| Any signed-in user can create listings | Accepted | "Authenticated" means anyone who can sign up. Whether sign-up needs email confirmation is still an open question |
| `ON DELETE CASCADE` | Accepted | Deleting a sponsor's account deletes their listings. Revisit if you need retention or soft-delete |
| Other sponsors cannot read published listings | By design | If investors or other sponsors should read published listings later, that is a new, deliberate policy and a change to the brief |
| New tables in `public` | Remember | Each new table needs its own `revoke` and policies, because Supabase's default grants apply to every table |

## How this was checked, and what was not

- **Checked:** the migration was run against an in-memory Postgres (PGlite) with a stand-in for Supabase's `auth` schema, and 20 checks passed with two fake users:
  - each user sees only their own rows;
  - one user cannot read, update or delete another's row;
  - inserting with another user's `owner_id` is rejected;
  - a user cannot reassign a row;
  - `anon` is denied on select and insert;
  - bad status, property type, negative price and blank title are rejected;
  - `updated_at` advances and `created_at` stays fixed.
- **Not checked:** the migration has **not** been applied to the real Supabase project, and the real Supabase `auth` schema, real sign-up, and a second real account have not been tried. After applying, repeat the two-account test from the design doc's section 7.

## Open questions

1. Should published listings ever be readable by other sponsors or by investors? (Not in this sprint's brief.)
2. Hard delete or soft delete when deleting screens are built?
3. Is email confirmation required at sign-up?
4. Should `status` or `property_type` become a Postgres enum later? Check constraints were chosen because they are easier to change.

## Sign-off

- Prepared by: Claude Code (draft)
- Reviewed by: ______________________ (the person who applies the migration)
- Date: ______________________
