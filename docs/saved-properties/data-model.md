# Saved Properties data model

## Project label

To be completed manually.

## `public.saved_properties`

Each row represents one property saved by one signed-in investor. The table
stores the relationship between the investor's account and an existing
`public.properties` row; it does not duplicate listing details.

| Column | Type | Constraints and purpose |
| --- | --- | --- |
| `id` | `uuid` | Primary key; generated with `gen_random_uuid()`. Identifies the saved-property row. |
| `user_id` | `uuid` | Required investor account ID; references `auth.users(id)` with `ON DELETE CASCADE`. Used to associate the saved row with the authenticated investor. |
| `property_id` | `uuid` | Required listing ID; references `public.properties(id)` with `ON DELETE CASCADE`. Identifies the property being saved. |
| `created_at` | `timestamptz` | Required; defaults to `now()`. Records when the property was saved. |

The named unique constraint `saved_properties_user_property_unique` on
(`user_id`, `property_id`) prevents an investor from saving the same property
more than once. The index `saved_properties_user_id_idx` supports lookups by
investor.

## Migration file

[`supabase/migrations/20260415000000_saved_properties.sql`](../../supabase/migrations/20260415000000_saved_properties.sql)
creates `public.saved_properties`, its unique constraint and index, and its
authenticated ownership policies.

## Row-level security

Row-level security (RLS) is enabled on `public.saved_properties`. All four
policies apply to the `authenticated` role and compare the row's `user_id` with
`auth.uid()`:

- **SELECT — `saved_properties_select_own`:** Investors can view only saved
  rows whose `user_id` matches their authenticated user ID.
- **INSERT — `saved_properties_insert_own`:** Investors can insert a row only
  when its `user_id` is their authenticated user ID (`WITH CHECK`).
- **UPDATE — `saved_properties_update_own`:** Investors can update only rows
  they own (`USING`), and the updated row must still belong to them
  (`WITH CHECK`).
- **DELETE — `saved_properties_delete_own`:** Investors can delete only rows
  whose `user_id` matches their authenticated user ID.

All table privileges are revoked from `anon`; `authenticated` is granted
SELECT, INSERT, UPDATE, and DELETE, subject to RLS.

Hiding a Save button in the browser is not access isolation: database RLS is
needed to prevent access to another investor's rows. The Supabase service role
bypasses RLS, so privileged server-side operations must not be treated as
protected by these policies.

## Existing resources

`public.properties` is the foreign key target because it is the existing
listings table confirmed in both the PREIShare and PREIShare-Dev Supabase
projects. Neither `public.properties` nor `public.property_listings` is
recreated. The migration also does not recreate or modify the pgvector
extension, embedding columns, or `match_properties` function.

The current application and feature brief identify `public.property_listings`
as the listings table, while the two existing Supabase projects contain
`public.properties` and lack `public.property_listings`. This repository/live
database schema discrepancy is acknowledged but is not fully resolved by
changing this foreign key target.

## Second-pass review

Previous SQL review: Yes; the corrected SQL requires another human review
before applying.

Reviewer name: Matthew Garside

Review date: December 2, 2026

Problems sent back to the agent: None for the previous version

## Apply status

Status: Not applied yet.

Previous attempt: PREIShare-Dev failed with PostgreSQL 42P01 because relation
`public.property_listings` does not exist. Both existing Supabase projects
contain `public.properties` but lack `public.property_listings`.

The corrected migration requires human review and manual application. The
repository and live database schema discrepancy remains acknowledged, not
fully resolved.

New Supabase project created: No.
