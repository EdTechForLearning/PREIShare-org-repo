// Server functions for a sponsor's property listings: list, create, update.
//
// Each body runs only on the server. Each one:
//   1. asks the existing session helper who is signed in, and refuses if nobody is;
//   2. uses the server Supabase client, which acts as that user, so Row Level
//      Security applies on top of everything checked here;
//   3. returns { ok, ... } results, never raw database errors or thrown errors.
//
// Ownership always comes from the verified session. Request bodies are
// validated by src/lib/listings/schema.ts, which has no owner field, so a body
// cannot choose, change or forge owner_id.
//
// Neither the browser client nor the service-role key is used here.
import { createServerFn } from '@tanstack/react-start'
import { getUser } from '../lib/auth/session'
import { parseCreateListing, parseUpdateListing } from '../lib/listings/schema'
import type { FieldErrors } from '../lib/listings/schema'
import { createServerSupabaseClient } from '../lib/supabase.server'
import type { PropertyListingRow, PropertyListingUpdate } from '../lib/supabase/types'

// What the app sends to the page: the table row WITHOUT the embedding columns.
// A vector is 1536 numbers, so it is never selected here (docs/pgvector-setup-plan.md,
// section 11). Keep this list in step with the columns in the migrations.
export type ListingRow = Omit<PropertyListingRow, 'embedding' | 'embedding_model'>

const LISTING_COLUMNS =
  'id,owner_id,title,summary,property_type,street,unit,city,region,postal_code,country,asking_price,currency,status,created_at,updated_at'

export type ListingsResult = { ok: true; listings: ListingRow[] } | { ok: false; error: string }

export type ListingMutationResult =
  { ok: true; listing: ListingRow } | { ok: false; error: string; fieldErrors?: FieldErrors }

// The input validator only passes the body through; validation happens in the
// handler so a bad body comes back as { ok: false, fieldErrors } instead of a
// thrown error.
const passThrough = (data: unknown) => data

/** Log the Postgres error code only, not the message or the user's input. */
function logFailure(action: string, error: { code?: string }) {
  console.error(`${action} failed`, error.code ?? 'unknown')
}

/** The signed-in sponsor's listings, newest first. An empty list is a success. */
export const listMyListings = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ListingsResult> => {
    const user = await getUser()
    if (!user) return { ok: false, error: 'You must be signed in to view listings.' }

    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('property_listings')
      .select(LISTING_COLUMNS)
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      logFailure('listMyListings', error)
      return { ok: false, error: 'Could not load your listings. Try again.' }
    }
    return { ok: true, listings: data }
  },
)

/** Create a listing owned by the signed-in sponsor. */
export const createListing = createServerFn({ method: 'POST' })
  .inputValidator(passThrough)
  .handler(async ({ data: body }): Promise<ListingMutationResult> => {
    const user = await getUser()
    if (!user) return { ok: false, error: 'You must be signed in to create a listing.' }

    const parsed = parseCreateListing(body)
    if (!parsed.ok) return parsed

    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('property_listings')
      .insert({ ...parsed.data, owner_id: user.id }) // owner from the session only
      .select(LISTING_COLUMNS)
      .single()

    if (error) {
      logFailure('createListing', error)
      return { ok: false, error: 'Could not create the listing. Check your input and try again.' }
    }
    return { ok: true, listing: data }
  })

/**
 * Change some fields of one of the signed-in sponsor's listings. A listing that
 * does not exist and a listing that belongs to someone else give the same
 * answer, so ids cannot be probed.
 */
export const updateListing = createServerFn({ method: 'POST' })
  .inputValidator(passThrough)
  .handler(async ({ data: body }): Promise<ListingMutationResult> => {
    const user = await getUser()
    if (!user) return { ok: false, error: 'You must be signed in to update a listing.' }

    const parsed = parseUpdateListing(body)
    if (!parsed.ok) return parsed

    const { id, ...patch } = parsed.data
    const changes: PropertyListingUpdate = patch

    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('property_listings')
      .update(changes)
      .eq('id', id)
      .eq('owner_id', user.id)
      .select(LISTING_COLUMNS)
      .maybeSingle()

    if (error) {
      logFailure('updateListing', error)
      return { ok: false, error: 'Could not update the listing. Check your input and try again.' }
    }
    if (!data) return { ok: false, error: 'Listing not found.' }
    return { ok: true, listing: data }
  })
