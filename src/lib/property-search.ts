// Server-only: turns a plain-language search into ranked listings.
// Contract: docs/match-properties-contract.md.
//
// Steps: check the text, embed it with the existing generator, call the database
// function match_properties, return the matches best first.
//
// WHICH CLIENT: pass in the signed-in user's client (createServerSupabaseClient from
// src/lib/supabase.server.ts). The database function runs with the caller's rights, so
// Row Level Security limits the matches to that user's own listings. Never pass the
// service-role client: it bypasses Row Level Security, and the function refuses it anyway.
//
// This file imports generate.ts, which is marked server-only, so a client import fails
// the build.
import type { SupabaseClient } from '@supabase/supabase-js'
import { generatePropertyEmbedding } from './embeddings/generate.ts'
import type { Database } from './supabase/types.ts'

/** One match. `similarity` is 1 minus the cosine distance, so HIGHER MEANS A BETTER MATCH. */
export type PropertyMatch = Database['public']['Functions']['match_properties']['Returns'][number]

export type PropertySearchErrorCode =
  | 'EMPTY_QUERY' //       nothing to search for; no service was called
  | 'QUERY_TOO_LONG' //    over MAX_QUERY_LENGTH characters; no service was called
  | 'EMBEDDING_FAILED' //  the text could not be turned into a vector
  | 'SEARCH_FAILED' //     the database call failed

export type PropertySearchResult =
  | { ok: true; matches: PropertyMatch[] } //  best match first; may be empty
  | { ok: false; code: PropertySearchErrorCode; message: string }

export const DEFAULT_MATCH_COUNT = 5
/** The same cap the database function enforces. */
export const MAX_MATCH_COUNT = 20
export const MAX_QUERY_LENGTH = 1000
/**
 * Relevance floor: a match scoring below this is dropped, so a query with no real match
 * (for example "spaceship engine parts") returns an empty list instead of five poor
 * results (requirement SC7). Measured on the ten sample listings: nonsense queries top out
 * at 0.166 and the weakest correct answer scores 0.357, so 0.25 sits in the gap. It is tied
 * to this embedding model and this data: re-measure if either changes.
 * See docs/match-properties-contract.md, section 7.
 */
export const MIN_SIMILARITY = 0.25

// Friendly text only: no SQL, no key, no stack (requirement SC11).
const UNAVAILABLE = 'Search is not available right now. Please try again in a moment.'

function fail(code: PropertySearchErrorCode, message: string): PropertySearchResult {
  return { ok: false, code, message }
}

/** A whole number from 1 to MAX_MATCH_COUNT; anything else becomes the default. */
function clampMatchCount(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_MATCH_COUNT
  return Math.min(Math.max(Math.trunc(n), 1), MAX_MATCH_COUNT)
}

/**
 * Search the signed-in user's listings by meaning.
 * Never throws: every failure comes back as { ok: false, code, message }.
 * An empty list of matches is a success, not an error.
 */
export async function searchPropertiesByText(
  supabase: SupabaseClient<Database>,
  query: string,
  matchCount: number = DEFAULT_MATCH_COUNT,
  minSimilarity: number = MIN_SIMILARITY,
): Promise<PropertySearchResult> {
  const text = (query ?? '').trim()
  if (text === '') return fail('EMPTY_QUERY', 'Type what you are looking for.')
  if (text.length > MAX_QUERY_LENGTH) {
    return fail('QUERY_TOO_LONG', `Please keep the search under ${MAX_QUERY_LENGTH} characters.`)
  }

  // A query is embedded as the plain text typed. With no summary, the generator's text
  // recipe returns just the trimmed text, which is exactly that.
  const embedded = await generatePropertyEmbedding({ title: text })
  if (!embedded.ok) {
    // The code and message are safe to log: they never hold the key or the query text.
    console.error('property search: embedding failed', embedded.code)
    return fail('EMBEDDING_FAILED', UNAVAILABLE)
  }

  const { data, error } = await supabase.rpc('match_properties', {
    query_embedding: JSON.stringify(embedded.embedding), // "[0.1,0.2,...]"
    match_count: clampMatchCount(matchCount),
  })
  if (error) {
    console.error('property search: database call failed', error.code ?? 'unknown')
    return fail('SEARCH_FAILED', UNAVAILABLE)
  }

  // Drop weak matches. The rest keep the database's order and exact scores.
  return { ok: true, matches: (data ?? []).filter((m) => m.similarity >= minSimilarity) }
}
