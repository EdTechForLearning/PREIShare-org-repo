// Server functions for an investor's private shortlist: list, save, remove.
//
// Each body runs only on the server. Each one:
//   1. asks the existing session helper who is signed in, and refuses if nobody is;
//   2. uses the server Supabase client, which acts as that user, so the Row Level
//      Security rules on saved_properties apply on top of everything checked here;
//   3. returns { ok, ... } results, never raw database errors or thrown errors.
//
// The page may send a property id. It may NOT choose the user id: that always comes
// from the verified session, and a body that carries a user id is refused.
//
// Table and columns: supabase/migrations/20260415000000_saved_properties.sql
// (saved_properties: id, user_id, property_id, created_at). Type: src/types/saved-property.ts.
//
// Neither the browser client nor the service-role key is used here, and this file
// adds no SQL. The listing details for the /saved card are not read here; that is
// a later step, so these functions return only the stored rows.
import { createServerFn } from '@tanstack/react-start'
import { getUser } from '../lib/auth/session'
import { createServerSupabaseClient } from '../lib/supabase.server'
import type { SavedProperty } from '../types'

// The stored row: the SavedProperty type without its SCREEN-only `listing` part.
export type SavedRow = Omit<SavedProperty, 'listing'>

const SAVED_COLUMNS = 'id,user_id,property_id,created_at'

export type ListSavedResult = { ok: true; items: SavedRow[] } | { ok: false; error: string }
export type SavePropertyResult = { ok: true; saved: SavedRow } | { ok: false; error: string }
export type RemoveSavedResult = { ok: true; removed: boolean } | { ok: false; error: string }

const SIGN_IN_REQUIRED = 'Sign in required.'

/**
 * True only when both ids are non-empty strings and they are the same one.
 * A plain function, not a server function, so a test can call it with no database.
 */
export function savedRowBelongsToUser(
  rowUserId: string | null | undefined,
  sessionUserId: string | null | undefined,
): boolean {
  if (typeof rowUserId !== 'string' || rowUserId.length === 0) return false
  if (typeof sessionUserId !== 'string' || sessionUserId.length === 0) return false
  return rowUserId === sessionUserId
}

// The input validator only passes the body through; checking happens in the handler so
// a bad body comes back as { ok: false, error } instead of a thrown error.
const passThrough = (data: unknown) => data

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Read the property id from a request body. Refuse a body that names a user. */
function propertyIdFrom(body: unknown): { ok: true; propertyId: string } | { ok: false; error: string } {
  const input = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  if ('userId' in input || 'user_id' in input) {
    return { ok: false, error: 'Do not send a user id. It comes from your sign-in.' }
  }
  const propertyId = typeof input.propertyId === 'string' ? input.propertyId.trim() : ''
  if (!propertyId) return { ok: false, error: 'A property id is required.' }
  if (!UUID.test(propertyId)) return { ok: false, error: 'That is not a valid property id.' }
  return { ok: true, propertyId }
}

/** Log the Postgres error code only, not the message or the user's input. */
function logFailure(action: string, error: { code?: string }) {
  console.error(`${action} failed`, error.code ?? 'unknown')
}

/** The signed-in investor's saved rows, newest first. An empty list is a success. */
export const listSavedProperties = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ListSavedResult> => {
    const user = await getUser()
    if (!user) return { ok: false, error: SIGN_IN_REQUIRED }

    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('saved_properties')
      .select(SAVED_COLUMNS)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      logFailure('listSavedProperties', error)
      return { ok: false, error: 'Could not load your saved properties. Try again.' }
    }
    return { ok: true, items: data.filter((row) => savedRowBelongsToUser(row.user_id, user.id)) }
  },
)

/**
 * Save one property for the signed-in investor. Saving it twice is fine: the second
 * call finds the existing row and returns it, so there is still one row.
 */
export const saveProperty = createServerFn({ method: 'POST' })
  .inputValidator(passThrough)
  .handler(async ({ data: body }): Promise<SavePropertyResult> => {
    const input = propertyIdFrom(body)
    if (!input.ok) return input

    const user = await getUser()
    if (!user) return { ok: false, error: SIGN_IN_REQUIRED }

    const supabase = createServerSupabaseClient()

    // Already saved by this investor? Then that is the answer.
    const existing = await supabase
      .from('saved_properties')
      .select(SAVED_COLUMNS)
      .eq('user_id', user.id)
      .eq('property_id', input.propertyId)
      .maybeSingle()
    if (existing.error) {
      logFailure('saveProperty (check)', existing.error)
      return { ok: false, error: 'Could not save this property. Try again.' }
    }
    if (existing.data && savedRowBelongsToUser(existing.data.user_id, user.id)) {
      return { ok: true, saved: existing.data }
    }

    // user_id comes from the session only.
    const inserted = await supabase
      .from('saved_properties')
      .insert({ user_id: user.id, property_id: input.propertyId })
      .select(SAVED_COLUMNS)
      .single()

    if (inserted.error) {
      // A double-click can race: the other request inserted first and the unique pair
      // (user_id, property_id) rejects this one. Read that row back and succeed.
      const again = await supabase
        .from('saved_properties')
        .select(SAVED_COLUMNS)
        .eq('user_id', user.id)
        .eq('property_id', input.propertyId)
        .maybeSingle()
      if (again.data && savedRowBelongsToUser(again.data.user_id, user.id)) {
        return { ok: true, saved: again.data }
      }
      logFailure('saveProperty', inserted.error)
      // One answer for "no such listing" and "not a listing you can read", so ids cannot be probed.
      return { ok: false, error: 'Could not save this property.' }
    }
    if (!savedRowBelongsToUser(inserted.data.user_id, user.id)) {
      return { ok: false, error: 'Could not save this property.' }
    }
    return { ok: true, saved: inserted.data }
  })

/**
 * Remove one property from the signed-in investor's shortlist. Removing something that
 * is not saved is not an error: it answers { ok: true, removed: false }.
 */
export const removeSavedProperty = createServerFn({ method: 'POST' })
  .inputValidator(passThrough)
  .handler(async ({ data: body }): Promise<RemoveSavedResult> => {
    const input = propertyIdFrom(body)
    if (!input.ok) return input

    const user = await getUser()
    if (!user) return { ok: false, error: SIGN_IN_REQUIRED }

    const supabase = createServerSupabaseClient()
    const found = await supabase
      .from('saved_properties')
      .select(SAVED_COLUMNS)
      .eq('user_id', user.id)
      .eq('property_id', input.propertyId)
      .maybeSingle()
    if (found.error) {
      logFailure('removeSavedProperty (check)', found.error)
      return { ok: false, error: 'Could not remove this property. Try again.' }
    }
    if (!found.data) return { ok: true, removed: false }

    // Never delete a row unless it is this session user's.
    if (!savedRowBelongsToUser(found.data.user_id, user.id)) {
      return { ok: false, error: 'You can only remove your own saved properties.' }
    }

    const { error } = await supabase
      .from('saved_properties')
      .delete()
      .eq('id', found.data.id)
      .eq('user_id', user.id)
    if (error) {
      logFailure('removeSavedProperty', error)
      return { ok: false, error: 'Could not remove this property. Try again.' }
    }
    return { ok: true, removed: true }
  })
