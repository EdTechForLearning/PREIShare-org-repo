/**
 * One saved property on an investor's private shortlist.
 *
 * Align this file with:
 * - supabase/migrations/20260415000000_saved_properties.sql
 * - docs/saved-properties/data-model.md
 *
 * DATABASE fields are columns stored on saved_properties.
 * SCREEN fields live under `listing`. They are read from the existing
 * property_listings row so a later /saved page can show a card. They are not
 * columns on saved_properties, and this file must not add an embedding or
 * vector field. Sprint 5 already stores one embedding on property_listings.
 *
 * UUIDs and timestamps come back from the database as strings.
 * saved_properties has no updated_at column, so there is none here.
 */

/** Columns stored on saved_properties. Not the whole listing. */
export type SavedPropertyRow = {
  /** DATABASE. Primary key of this shortlist row. */
  id: string
  /** DATABASE. Signed-in investor. Policies compare this to auth.uid(). */
  user_id: string
  /** DATABASE. Foreign key to the existing property_listings row. A pointer, not a copy of the listing. */
  property_id: string
  /** DATABASE. When this investor saved the property (timestamp as text). */
  created_at: string
}

/**
 * SCREEN only. Display fields from the existing property_listings row, using
 * the same column names the listings code already uses (src/lib/listings/schema.ts).
 * None of these are columns on saved_properties.
 */
export type SavedPropertyListing = {
  /** SCREEN. Listing title. */
  title: string
  /** SCREEN. Short description. The listings table calls it summary. */
  summary: string | null
  /** SCREEN. Where the property is: the city, plus the region when there is one. */
  city: string
  region: string | null
}

/**
 * What a later /saved page needs for one saved property:
 * the stored shortlist row plus the listing fields for the screen.
 */
export type SavedProperty = SavedPropertyRow & {
  /** SCREEN. Read from property_listings through property_id. */
  listing: SavedPropertyListing
}
