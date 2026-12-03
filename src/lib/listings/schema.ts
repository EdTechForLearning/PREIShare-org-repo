// Validation for listing input, shared by the server functions in
// src/server/listings.ts and the forms built on top of them later.
//
// Field names, required fields, defaults and allowed values mirror
// supabase/migrations/20250321000000_sponsors_properties_rls.sql and
// docs/data-model/property-listings-schema.md. Change them together.
//
// This is a small hand-written validator, not a library, so it adds no
// dependency. It never throws on bad input: it returns field errors.
//
// Only the fields a sponsor may set are listed here. owner_id, id and the
// timestamps are not, so a request body can never carry them through.
import type { CurrencyCode, ListingStatus, PropertyType } from '../../types'
import { LISTING_STATUS_LABELS, PROPERTY_TYPE_LABELS } from '../labels'

export const PROPERTY_TYPES = Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[]
export const LISTING_STATUSES = Object.keys(LISTING_STATUS_LABELS) as ListingStatus[]

// Written out in full; the check below fails typecheck if CurrencyCode gains a
// value that is missing here.
export const CURRENCIES = ['USD', 'CAD', 'EUR', 'GBP'] as const satisfies readonly CurrencyCode[]
type MissingCurrency = Exclude<CurrencyCode, (typeof CURRENCIES)[number]>
const currenciesAreComplete: MissingCurrency extends never ? true : false = true
void currenciesAreComplete

/** What a sponsor may send to create a listing, after validation. */
export type CreateListingInput = {
  title: string
  summary: string | null
  property_type: PropertyType
  street: string
  unit: string | null
  city: string
  region: string | null
  postal_code: string | null
  country: string
  asking_price: number | null
  currency: CurrencyCode
  status: ListingStatus
}

/** The same fields, all optional, plus the id of the listing to change. */
export type UpdateListingInput = Partial<CreateListingInput> & { id: string }

export type ListingField = keyof CreateListingInput
export type FieldErrors = Partial<Record<ListingField | 'id', string>>

export type ParseResult<T> =
  { ok: true; data: T } | { ok: false; error: string; fieldErrors: FieldErrors }

const MAX_PRICE = 999_999_999_999.99 // numeric(14, 2) holds up to 12 digits before the point
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Rule = (value: unknown) => { value: unknown } | { error: string }

function text(label: string, max: number, required: boolean): Rule {
  return (value) => {
    if (value === undefined || value === null) {
      return required ? { error: `${label} is required.` } : { value: null }
    }
    if (typeof value !== 'string') return { error: `${label} must be text.` }
    const trimmed = value.trim()
    if (trimmed === '') return required ? { error: `${label} is required.` } : { value: null }
    if (trimmed.length > max) return { error: `${label} must be ${max} characters or fewer.` }
    return { value: trimmed }
  }
}

function oneOf<T extends string>(label: string, allowed: readonly T[]): Rule {
  return (value) =>
    typeof value === 'string' && (allowed as readonly string[]).includes(value)
      ? { value }
      : { error: `${label} must be one of: ${allowed.join(', ')}.` }
}

// Form-like input: a price may arrive as a string. Empty means "no price yet".
const price: Rule = (value) => {
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
    return { value: null }
  }
  const number =
    typeof value === 'number' ? value : typeof value === 'string' ? Number(value.trim()) : NaN
  if (!Number.isFinite(number)) return { error: 'Asking price must be a number.' }
  if (number < 0) return { error: 'Asking price must be zero or more.' }
  if (number > MAX_PRICE) return { error: 'Asking price is too large.' }
  if (Math.round(number * 100) / 100 !== number) {
    return { error: 'Asking price can have at most 2 decimal places.' }
  }
  return { value: number }
}

type FieldSpec = { rule: Rule; required: boolean; defaultValue?: unknown }

const FIELDS: Record<ListingField, FieldSpec> = {
  title: { rule: text('Title', 200, true), required: true },
  summary: { rule: text('Summary', 5000, false), required: false },
  property_type: { rule: oneOf('Property type', PROPERTY_TYPES), required: true },
  street: { rule: text('Street', 300, true), required: true },
  unit: { rule: text('Unit', 100, false), required: false },
  city: { rule: text('City', 120, true), required: true },
  region: { rule: text('Region', 120, false), required: false },
  postal_code: { rule: text('Postal code', 20, false), required: false },
  country: { rule: text('Country', 100, true), required: false, defaultValue: 'US' },
  asking_price: { rule: price, required: false },
  currency: { rule: oneOf('Currency', CURRENCIES), required: false, defaultValue: 'USD' },
  status: { rule: oneOf('Status', LISTING_STATUSES), required: false, defaultValue: 'draft' },
}

const FIELD_NAMES = Object.keys(FIELDS) as ListingField[]

function asRecord(input: unknown): Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : {}
}

/**
 * Validate a new listing. Unknown keys, including owner_id, id and timestamps,
 * are ignored. Missing optional fields become null or their default.
 */
export function parseCreateListing(input: unknown): ParseResult<CreateListingInput> {
  const raw = asRecord(input)
  const data: Record<string, unknown> = {}
  const fieldErrors: FieldErrors = {}

  for (const name of FIELD_NAMES) {
    const spec = FIELDS[name]
    const given = raw[name]
    const missing =
      given === undefined || given === null || (typeof given === 'string' && given.trim() === '')
    if (missing && spec.defaultValue !== undefined) {
      data[name] = spec.defaultValue
      continue
    }
    const result = spec.rule(given)
    if ('error' in result) fieldErrors[name] = result.error
    else data[name] = result.value
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Fix the highlighted fields and try again.', fieldErrors }
  }
  return { ok: true, data: data as CreateListingInput }
}

/**
 * Validate a partial update. Only fields that were sent are checked and
 * returned. A required field that was sent blank is an error; an optional one
 * sent blank is cleared to null. owner_id, id (apart from the target id) and
 * the timestamps are never accepted.
 */
export function parseUpdateListing(input: unknown): ParseResult<UpdateListingInput> {
  const raw = asRecord(input)
  const fieldErrors: FieldErrors = {}
  const patch: Record<string, unknown> = {}

  const id = typeof raw.id === 'string' ? raw.id.trim() : ''
  if (!UUID.test(id)) fieldErrors.id = 'Listing id must be a valid id.'

  for (const name of FIELD_NAMES) {
    if (raw[name] === undefined) continue
    const spec = FIELDS[name]
    const required = spec.required || spec.defaultValue !== undefined
    const given = raw[name]
    const blank = given === null || (typeof given === 'string' && given.trim() === '')
    if (blank && required) {
      fieldErrors[name] = 'This field cannot be blank.'
      continue
    }
    const result = spec.rule(given)
    if ('error' in result) fieldErrors[name] = result.error
    else patch[name] = result.value
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Fix the highlighted fields and try again.', fieldErrors }
  }
  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No changes to save.', fieldErrors: {} }
  }
  return { ok: true, data: { ...(patch as Partial<CreateListingInput>), id } }
}
