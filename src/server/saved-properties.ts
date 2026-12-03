import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { createServerClient } from '../lib/supabase/server'
import type { SavedProperty } from '../types/saved-property'

export type ListSavedResult =
  | { ok: true; items: SavedProperty[] }
  | { ok: false; error: string }

export type SavePropertyResult =
  | { ok: true; saved: SavedProperty }
  | { ok: false; error: string }

export type RemoveSavedResult =
  | { ok: true; removed: boolean }
  | { ok: false; error: string }

type SavedRow = {
  id: string
  user_id: string
  property_id: string
  created_at: string
}

type SupabaseError = {
  code?: string
  message: string
  name?: string
  status?: number
}

type SavedSupabaseClient = {
  auth: {
    getUser: () => Promise<{
      data: { user: { id: string } | null }
      error: SupabaseError | null
    }>
  }
  from: (table: string) => SavedTable
}

type SavedQuery = {
  select: (columns: string) => SavedQuery
  eq: (column: string, value: string) => SavedQuery
  order: (
    column: string,
    options: { ascending: boolean }
  ) => Promise<{ data: unknown; error: SupabaseError | null }>
  maybeSingle: () => Promise<{ data: unknown; error: SupabaseError | null }>
  insert: (values: Record<string, string>) => SavedQuery
  delete: () => SavedQuery
  single: () => Promise<{ data: unknown; error: SupabaseError | null }>
}

type SavedTable = SavedQuery

const propertyIdSchema = z
  .union([
    z.object({ propertyId: z.string().trim().uuid('Property id must be a valid UUID') }).strict(),
    z.object({ property_id: z.string().trim().uuid('Property id must be a valid UUID') }).strict(),
  ])

/** Browser input must contain only a property ID; ownership comes from the verified session. */
function propertyIdFromBrowser(input: unknown): string {
  const parsed = propertyIdSchema.parse(input)

  if ('propertyId' in parsed) {
    return parsed.propertyId
  }

  return parsed.property_id
}

/** Authentication is verified by Supabase; browser-supplied identity is never trusted. */
async function sessionUserId(): Promise<
  { ok: true; userId: string } | { ok: false; error: string }
> {
  const supabase = createServerClient() as unknown as SavedSupabaseClient
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user?.id) {
    return { ok: false, error: 'You must be signed in to manage saved properties.' }
  }

  return { ok: true, userId: data.user.id }
}

/** Pure ownership check: missing or mismatched IDs never count as belonging to the user. */
export function savedRowBelongsToUser(
  rowUserId: string | null | undefined,
  sessionUserId: string | null | undefined
): boolean {
  if (
    typeof rowUserId !== 'string' ||
    typeof sessionUserId !== 'string'
  ) {
    return false
  }

  const ownedId = rowUserId.trim()
  const currentId = sessionUserId.trim()

  return Boolean(ownedId) && Boolean(currentId) && ownedId === currentId
}

type ListingDisplayRow = {
  title?: unknown
  summary?: unknown
  description?: unknown
  city?: unknown
  region?: unknown
  postal_code?: unknown
  country?: unknown
  address_line1?: unknown
  address_line2?: unknown
  location?: unknown
}

function recordValue(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function nullableStringValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

function toSavedProperty(
  row: SavedRow,
  listingValue: unknown
): SavedProperty {
  const listingArray = Array.isArray(listingValue) ? listingValue : null
  const listing = recordValue(listingArray?.[0] ?? listingValue) as
    | ListingDisplayRow
    | null

  let location = listing ? nullableStringValue(listing.location) : null

  // The existing listing model exposes summary and address/location fields.
  // Reuse them to build the nested screen contract without storing them here.
  if (!location && listing) {
    const locationParts = [
      listing.city,
      listing.region,
      listing.postal_code,
      listing.country,
    ]
      .filter((part): part is string => typeof part === 'string' && Boolean(part))

    location = locationParts.length ? locationParts.join(', ') : null
  }

  return {
    id: row.id,
    user_id: row.user_id,
    property_id: row.property_id,
    created_at: row.created_at,
    listing: {
      title: listing ? stringValue(listing.title) : '',
      description: listing
        ? stringValue(listing.description || listing.summary)
        : '',
      location,
    },
  }
}

function savedRowValue(value: unknown): SavedRow | null {
  const row = recordValue(value)
  if (
    !row ||
    typeof row.id !== 'string' ||
    typeof row.user_id !== 'string' ||
    typeof row.property_id !== 'string' ||
    typeof row.created_at !== 'string'
  ) {
    return null
  }

  return {
    id: row.id,
    user_id: row.user_id,
    property_id: row.property_id,
    created_at: row.created_at,
  }
}

function listingValueForRow(value: unknown): unknown {
  const row = recordValue(value)
  return row?.properties ?? row?.property ?? null
}

/** Load this user's shortlist, newest first. RLS and the explicit user filter both apply. */
export const listSavedProperties = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ListSavedResult> => {
    const session = await sessionUserId()
    if (!session.ok) {
      return { ok: false, error: session.error }
    }

    const supabase = createServerClient() as unknown as SavedSupabaseClient
    const { data, error } = await supabase
      .from('saved_properties')
      .select('*, properties(*)')
      .eq('user_id', session.userId)
      .order('created_at', { ascending: false })

    if (error) {
      return { ok: false, error: 'Could not load saved properties. Please try again.' }
    }

    const items: SavedProperty[] = []
    for (const value of Array.isArray(data) ? data : []) {
      const row = savedRowValue(value)
      if (!row || !savedRowBelongsToUser(row.user_id, session.userId)) {
        continue
      }

      items.push(toSavedProperty(row, listingValueForRow(value)))
    }

    return { ok: true, items }
  }
)

/** Idempotent save: an existing owned pair succeeds without creating a duplicate row. */
export const saveProperty = createServerFn({ method: 'POST' })
  .validator(propertyIdFromBrowser)
  .handler(async ({ data }): Promise<SavePropertyResult> => {
    const session = await sessionUserId()
    if (!session.ok) {
      return { ok: false, error: session.error }
    }

    const supabase = createServerClient() as unknown as SavedSupabaseClient
    const existing = await supabase
      .from('saved_properties')
      .select('*, properties(*)')
      .eq('user_id', session.userId)
      .eq('property_id', data)
      .maybeSingle()

    if (existing.error) {
      return { ok: false, error: 'Could not check the saved property. Please try again.' }
    }

    const existingRow = savedRowValue(existing.data)
    if (
      existingRow &&
      savedRowBelongsToUser(existingRow.user_id, session.userId)
    ) {
      return {
        ok: true,
        saved: toSavedProperty(
          existingRow,
          listingValueForRow(existing.data)
        ),
      }
    }

    const inserted = await supabase
      .from('saved_properties')
      .insert({
        user_id: session.userId,
        property_id: data,
      })
      .select('*, properties(*)')
      .single()

    if (!inserted.error) {
      const insertedRow = savedRowValue(inserted.data)
      if (
        insertedRow &&
        savedRowBelongsToUser(insertedRow.user_id, session.userId)
      ) {
        return {
          ok: true,
          saved: toSavedProperty(
            insertedRow,
            listingValueForRow(inserted.data)
          ),
        }
      }
    }

    // A concurrent duplicate insert may win first. Recheck the owned pair and succeed if it exists.
    if (inserted.error?.code === '23505') {
      const concurrent = await supabase
        .from('saved_properties')
        .select('*, properties(*)')
        .eq('user_id', session.userId)
        .eq('property_id', data)
        .maybeSingle()

      if (!concurrent.error) {
        const concurrentRow = savedRowValue(concurrent.data)
        if (
          concurrentRow &&
          savedRowBelongsToUser(concurrentRow.user_id, session.userId)
        ) {
          return {
            ok: true,
            saved: toSavedProperty(
              concurrentRow,
              listingValueForRow(concurrent.data)
            ),
          }
        }
      }
    }

    return { ok: false, error: 'Could not save the property. Please try again.' }
  })

/** Remove only the verified user's saved row, found by both owner and property ID. */
export const removeSavedProperty = createServerFn({ method: 'POST' })
  .validator(propertyIdFromBrowser)
  .handler(async ({ data }): Promise<RemoveSavedResult> => {
    const session = await sessionUserId()
    if (!session.ok) {
      return { ok: false, error: session.error }
    }

    const supabase = createServerClient() as unknown as SavedSupabaseClient
    const found = await supabase
      .from('saved_properties')
      .select('id, user_id, property_id, created_at')
      .eq('user_id', session.userId)
      .eq('property_id', data)
      .maybeSingle()

    if (found.error) {
      return { ok: false, error: 'Could not find the saved property. Please try again.' }
    }

    const row = savedRowValue(found.data)
    if (
      !row ||
      !savedRowBelongsToUser(row.user_id, session.userId)
    ) {
      return { ok: true, removed: false }
    }

    const deleted = await supabase
      .from('saved_properties')
      .delete()
      .eq('id', row.id)
      .eq('user_id', session.userId)
      .select('id, user_id, property_id, created_at')
      .maybeSingle()

    if (deleted.error) {
      return { ok: false, error: 'Could not remove the saved property. Please try again.' }
    }

    return { ok: true, removed: Boolean(savedRowValue(deleted.data)) }
  })
