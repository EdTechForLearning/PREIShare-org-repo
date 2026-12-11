import { createServerFn } from '@tanstack/react-start'
import { useEffect, useState } from 'react'
import { getUser } from '../../lib/auth/session'
import { searchPropertiesByText } from '../../lib/property-search'
import type { PropertyMatch } from '../../lib/property-search'
import { createServerSupabaseClient } from '../../lib/supabase.server'
import type { SavedProperty } from '../../types/saved-property'

/**
 * "More like this" for one saved property.
 *
 * It reuses the existing similarity helper and adds none of its own. The helper,
 * searchPropertiesByText in src/lib/property-search.ts, embeds text and calls the
 * match_properties database function. It is server-only, so a browser component cannot
 * import it directly. findSimilar below is the thin server-call wrapper: it only checks
 * who is signed in and forwards the text to that helper. This file has no SQL, no
 * embedding code and no key, and it never reads the saved_properties table.
 *
 * The search runs with the signed-in user's own client, so Row Level Security limits the
 * matches to that investor's readable listings. The saved property itself usually comes
 * back as the best match, so it is dropped before the list is capped.
 */
type MoreLikeThisProps = {
  saved: SavedProperty
}

const MAX_SIMILAR = 3
// The helper accepts at most 1000 characters of text.
const MAX_QUERY_LENGTH = 900

type SimilarResult = { ok: true; matches: PropertyMatch[] } | { ok: false }

const findSimilar = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => data)
  .handler(async ({ data }): Promise<SimilarResult> => {
    const body = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {}
    const query = typeof body.query === 'string' ? body.query : ''
    if (query.trim() === '' || query.length > MAX_QUERY_LENGTH + 100) return { ok: false }

    const user = await getUser()
    if (!user) return { ok: false }

    const result = await searchPropertiesByText(createServerSupabaseClient(), query)
    return result.ok ? { ok: true, matches: result.matches } : { ok: false }
  })

type Status = 'loading' | 'ready' | 'error'

function queryTextFor(saved: SavedProperty): string {
  const { title, summary, city, region } = saved.listing
  const text = [title, summary, [city, region].filter(Boolean).join(', ')]
    .filter(Boolean)
    .join('. ')
  return text.slice(0, MAX_QUERY_LENGTH)
}

export function MoreLikeThis({ saved }: MoreLikeThisProps) {
  const propertyId = saved.property_id
  const queryText = queryTextFor(saved)
  const [items, setItems] = useState<PropertyMatch[]>([])
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    // A newer property or an unmount marks this run stale, so a slow old answer
    // can never replace the answer for the property shown now.
    let stale = false
    setStatus('loading')

    async function loadSimilar() {
      try {
        const result = await findSimilar({ data: { query: queryText } })
        if (stale) return
        if (!result.ok) {
          setItems([])
          setStatus('error')
          return
        }
        // Keep the helper's order. Drop the saved property itself, then cap the list.
        setItems(result.matches.filter((match) => match.id !== propertyId).slice(0, MAX_SIMILAR))
        setStatus('ready')
      } catch {
        if (stale) return
        setItems([])
        setStatus('error')
      }
    }

    void loadSimilar()
    return () => {
      stale = true
    }
  }, [propertyId, queryText])

  if (status === 'loading') {
    return <p className="m-0 text-sm text-[var(--sea-ink-soft)]">Looking for similar listings...</p>
  }

  if (status === 'error') {
    return (
      <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
        Similar listings could not be loaded. Please try again later.
      </p>
    )
  }

  if (items.length === 0) {
    return (
      <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
        No similar listings to show yet.
      </p>
    )
  }

  return (
    <section aria-label="More like this" className="grid gap-2">
      <h3 className="m-0 text-sm font-semibold text-[var(--sea-ink)]">More like this</h3>
      <ul className="m-0 grid list-none gap-1 p-0">
        {items.map((item) => (
          <li key={item.id} className="text-sm text-[var(--sea-ink)]">
            {item.title}
            <span className="text-[var(--sea-ink-soft)]">
              {' '}
              ({[item.city, item.region].filter(Boolean).join(', ')})
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
