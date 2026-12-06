import { createFileRoute } from '@tanstack/react-router'
import { getUser } from '../../../lib/auth/session'
import { searchPropertiesByText } from '../../../lib/property-search'
import { createServerSupabaseClient } from '../../../lib/supabase.server'

// POST /api/properties/search
// Contract: docs/match-properties-contract.md, section 7.
//
// A thin wrapper. It checks who is signed in, reads the body and hands the text to
// searchPropertiesByText, which embeds it and calls the match_properties database
// function. There is no SQL, embedding or ranking code here.
//
// The search runs with the SIGNED-IN USER'S client, so Row Level Security limits the
// matches to that user's own listings. This route never uses the service-role client.

// A search is one sentence. This only stops a huge body from being read into memory.
const MAX_BODY_BYTES = 10_000

type Failure = { error: string; results: [] }

// Private listings must not be stored by a browser cache or a shared cache.
function reply(body: object, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

function failure(status: number, error: string): Response {
  const body: Failure = { error, results: [] }
  return reply(body, status)
}

export const Route = createFileRoute('/api/properties/search')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          // 1. Who is asking. No valid session, no search (and no listing text).
          const user = await getUser()
          if (!user) return failure(401, 'Please sign in to search.')

          // 2. The body: JSON with a text "query".
          const raw = await request.text()
          if (raw.length > MAX_BODY_BYTES) return failure(413, 'That request is too large.')
          let query: unknown
          try {
            query = (JSON.parse(raw) as { query?: unknown } | null)?.query
          } catch {
            return failure(400, 'Send JSON like {"query": "quiet cabin near water"}.')
          }
          if (typeof query !== 'string' || query.trim() === '') {
            return failure(400, 'Type what you are looking for.')
          }

          // 3. Embed and search, as the signed-in user.
          const result = await searchPropertiesByText(createServerSupabaseClient(), query)
          if (!result.ok) {
            const bad = result.code === 'EMPTY_QUERY' || result.code === 'QUERY_TOO_LONG'
            return failure(bad ? 400 : 500, result.message)
          }
          return reply({ query: query.trim(), results: result.matches })
        } catch (err) {
          // Anything unexpected. Log the kind of error only: the message could hold the
          // user's text, and nothing here may reach the browser.
          console.error('property search route failed', err instanceof Error ? err.name : 'unknown')
          return failure(500, 'Search is not available right now. Please try again in a moment.')
        }
      },
    },
  },
})
