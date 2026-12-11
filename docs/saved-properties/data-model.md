# Saved properties data model

This is the contract later steps will type against. Column names must stay `id`, `user_id`, `property_id` and `created_at`. Brief: `docs/saved-properties/feature-brief.md`.

## Migration file

- Path: `supabase/migrations/20260415000000_saved_properties.sql`
- Creates: `public.saved_properties`, a unique pair on `(user_id, property_id)`, an index on `user_id`, Row Level Security, and four policies for the `authenticated` role.
- Does not create or change: `public.property_listings`, pgvector, the `embedding` column, `match_properties`, or `.github/workflows/pr-ci.yml`.

## Columns (later steps must keep these names)

| Column | Type | Rule |
| --- | --- | --- |
| `id` | uuid | Primary key, default `gen_random_uuid()` |
| `user_id` | uuid | Not null, default `auth.uid()`, references `auth.users (id)` on delete cascade. Policies compare it to `auth.uid()` |
| `property_id` | uuid | Not null, references the existing listings table `public.property_listings (id)` on delete cascade |
| `created_at` | timestamptz | Not null, default `now()` |

Also: unique constraint `saved_properties_user_property_unique` on `(user_id, property_id)`, so an investor cannot save the same listing twice, and index `saved_properties_user_id_idx` on `user_id`, so "show my saves" does not scan other investors' rows.

## Foreign key target

- Listings table used: `public.property_listings`.
- Why this name: the feature brief records `property_listings` as the listings table, created by `supabase/migrations/20250321000000_sponsors_properties_rls.sql`. This repo has no `public.properties` table, so the usual tutorial name does not apply here.
- This migration does not create that table: yes. It only points at it.

## Policies (plain language)

| Policy | Action | Who | Rule |
| --- | --- | --- | --- |
| `saved_properties_select_own` | SELECT | authenticated | USING `user_id = (select auth.uid())`. You see only your own notes, so investor A never sees investor B's |
| `saved_properties_insert_own` | INSERT | authenticated | WITH CHECK `user_id = (select auth.uid())` and the listing must be one you can read. You cannot insert a note that claims to be someone else's |
| `saved_properties_update_own` | UPDATE | authenticated | USING `user_id = (select auth.uid())` to edit only your own notes, and WITH CHECK the same rule plus a readable listing, so a note cannot be handed to another investor |
| `saved_properties_delete_own` | DELETE | authenticated | USING `user_id = (select auth.uid())`. You can remove only your own notes |
| (none) | any | anon | No policy. Privileges are revoked, so a visitor who is not signed in gets nothing |

"A listing you can read" is the decision in the brief: the shortlist is built on the existing owner-only rules, so today an investor can save only their own listings. The check is an `exists()` lookup on `property_listings` that runs under the caller's rights, so the owner-only rules on that table apply to it. A foreign key alone would not do this, because foreign key checks run with the table owner's rights and would accept any listing id that exists.

## Second-pass review

The SQL was read line by line before any apply. Checks, against the file as committed:

- Only `public.saved_properties` is created. No `create table` or `alter table` for `property_listings`, no `create extension`, no `embedding` column, no `match_properties`: confirmed by searching the file.
- All four policies mention `auth.uid()`. There is no `using (true)`.
- Insert and update both have `with check` on `user_id`, so another person's `user_id` cannot be inserted or moved onto.
- `anon` is revoked and has no policy. `authenticated` is granted select, insert, update and delete. **Correction after applying:** the grants query showed `authenticated` also held TRUNCATE, REFERENCES and TRIGGER, which Supabase's default privileges add to every new table and a grant does not remove. The first version of this review missed that. The migration now ends with a revoke of those three, so `authenticated` keeps only the four it needs.
- No keys, tokens, URLs with keys, or passwords are in the file or in this doc.
- Not checked: the SQL has not been run against a database or parsed by one, so a syntax error is not ruled out.
- Reviewer for the checks above: the coding agent that wrote the files. **Human review by Isaac B: done on 2026-12-10, before applying.** Isaac B read the SQL against the checklist (only `saved_properties` created, `auth.uid()` in every policy, `WITH CHECK` on insert and update, `anon` revoked, no secrets) and reported that it looked good. The syntax worry above is closed, because the file ran in Supabase and returned "Success".
- Problems sent back to the agent: none.

## Apply status

- Applied to the existing Supabase project: **Applied on 2026-12-10** by pasting the reviewed file into that project's SQL Editor. The editor warned about destructive operations, which are only the four `drop policy if exists` lines on the new table, and the run returned "Success. No rows returned." The later `revoke truncate, references, trigger` line was run separately, as the same statement that is now in the file.
- Project label: the existing Supabase project the app already uses. The project name was not recorded here.
- New Supabase project created: no.

## Verification results (2026-12-10)

Run in the Supabase SQL Editor against the applied table. Account A is a test account that owns the listing, and account B is a second test account. No user ids, emails or keys are recorded here.

| Check | Result |
| --- | --- |
| Table exists | `to_regclass('public.saved_properties')` returned `saved_properties` |
| Row Level Security on | `relrowsecurity` was `true` |
| Policies | Four rows, select, insert, update and delete, all for `authenticated` |
| Grants after the revoke | `authenticated` has exactly INSERT, SELECT, UPDATE, DELETE. `anon` has none. `postgres` and `service_role` keep everything, which is expected |
| Two accounts | `a_sees=1, b_sees=0, b_forge_as_a=blocked, b_saves_a_listing=blocked, b_deleted=0` |
| Signed out | `permission denied for table saved_properties` |

How the two-account check ran: a script inside a transaction set the role to `authenticated` and set the sign-in claims to account A, saved a listing A owns, then switched the claims to account B. As B it counted rows (0), tried to insert a row claiming A's `user_id` (blocked), tried to save A's listing under B's own id (blocked, because B cannot read that listing), and tried to delete A's row (0 rows). The script ended with a deliberate error, so everything rolled back and no test rows remain.

Not covered by these checks: update was not exercised directly, and nothing was tested through the app, because the Save button and `/saved` page do not exist yet. Re-run the two-account check through the app once they do.

## Risks

- A hidden Save button is not isolation. These policies are.
- The service-role key bypasses Row Level Security. It is not in this repo, and the shortlist must never use the admin client.
- Foreign key checks bypass Row Level Security, which is why the insert and update rules add the explicit `exists()` check.
- Because `property_listings` is owner-only today, an investor can save only their own listings. Letting investors save other sponsors' listings needs its own human decision and a second reviewer first.
