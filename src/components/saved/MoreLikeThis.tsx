import { useEffect, useState } from 'react'
import { searchProperties } from '../../lib/property-search'
import type { SavedProperty } from '../../types/saved-property'

const MAX_SIMILAR = 3

type SearchStatus = 'loading' | 'ready' | 'error'

export function MoreLikeThis({ saved }: { saved: SavedProperty }) {
  const searchText = [
    saved.listing.title,
    saved.listing.description,
    saved.listing.location,
  ]
    .filter((part): part is string => typeof part === 'string' && Boolean(part.trim()))
    .join(' ')
    .slice(0, 500)
    .trim()

  const [results, setResults] = useState<{ id: string; title: string }[]>([])
  const [status, setStatus] = useState<SearchStatus>('loading')

  useEffect(() => {
    let active = true

    setStatus('loading')
    setResults([])

    async function loadSimilarProperties() {
      try {
        if (!searchText) {
          throw new Error('A listing description is required.')
        }

        const matches = await searchProperties({
          data: {
            query: searchText,
            matchCount: MAX_SIMILAR + 1,
          },
        })

        const recommendations = matches
          .filter((property) => property.id !== saved.property_id)
          .slice(0, MAX_SIMILAR)

        if (active) {
          setResults(recommendations)
          setStatus('ready')
        }
      } catch {
        if (active) {
          setStatus('error')
        }
      }
    }

    void loadSimilarProperties()

    return () => {
      active = false
    }
  }, [saved.property_id, searchText])

  if (status === 'loading') {
    return (
      <p role="status" aria-live="polite" className="text-sm text-slate-600">
        Looking for similar listings…
      </p>
    )
  }

  if (status === 'error') {
    return (
      <p role="alert" className="text-sm text-red-800">
        Similar listings could not be loaded. Try again later.
      </p>
    )
  }

  if (results.length === 0) {
    return (
      <p role="status" aria-live="polite" className="text-sm text-slate-600">
        No similar listings yet.
      </p>
    )
  }

  return (
    <section aria-labelledby="more-like-this-heading" className="space-y-3">
      <h2 id="more-like-this-heading" className="text-xl font-semibold text-slate-900">
        More like this
      </h2>
      <ul className="space-y-2">
        {results.map((property) => (
          <li key={property.id} className="text-sm font-medium text-slate-800">
            {property.title}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default MoreLikeThis
