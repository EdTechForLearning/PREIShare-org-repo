import { useEffect, useState } from 'react'
// Type only: erased at build time, so no server code reaches the browser.
import type { PropertyMatch } from '../../lib/property-search'
import type { SavedProperty } from '../../types'

/**
 * "More like this" for one saved property.
 *
 * It reuses the existing similarity search and adds none of its own: it posts the saved
 * listing's text to /api/properties/search, the same route src/routes/search.tsx uses.
 * That route calls searchPropertiesByText (src/lib/property-search.ts), which embeds the
 * text and calls the match_properties database function as the signed-in user. This file
 * has no SQL, no embedding code and no key, and it never reads the saved_properties table.
 *
 * Because the search runs as the signed-in user, Row Level Security limits the matches to
 * that investor's own readable listings. The saved property itself usually comes back as
 * the best match, so it is dropped here before the list is capped.
 */
type MoreLikeThisProps = {
  saved: SavedProperty
}

const MAX_SIMILAR = 3
// The search route accepts at most 1000 characters of text.
const MAX_QUERY_LENGTH = 900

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
    const controller = new AbortController()
    setStatus('loading')

    async function loadSimilar() {
      try {
        const response = await fetch('/api/properties/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: queryText }),
          signal: controller.signal,
        })
        const data = (await response.json().catch(() => null)) as {
          results?: PropertyMatch[]
        } | null
        if (!response.ok || !data || !Array.isArray(data.results)) {
          setItems([])
          setStatus('error')
          return
        }
        // Keep the server's order. Drop the saved property itself, then cap the list.
        setItems(data.results.filter((match) => match.id !== propertyId).slice(0, MAX_SIMILAR))
        setStatus('ready')
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setItems([])
        setStatus('error')
      }
    }

    void loadSimilar()
    return () => controller.abort()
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
