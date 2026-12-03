import { useEffect, useState } from 'react'
import type { SavedProperty } from '../../types/saved-property'

const MAX_SIMILAR = 3

type SimilarProperty = {
  id: string
  title: string
}

type SearchStatus = 'loading' | 'ready' | 'error'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isSimilarProperty(value: unknown): value is SimilarProperty {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string'
  )
}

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

  const [results, setResults] = useState<SimilarProperty[]>([])
  const [status, setStatus] = useState<SearchStatus>('loading')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setStatus('loading')
    setResults([])

    async function loadSimilarProperties() {
      try {
        if (!searchText) {
          throw new Error('A listing description is required.')
        }

        const params = new URLSearchParams({
          q: searchText,
          limit: String(MAX_SIMILAR + 1),
        })
        const response = await fetch(
          `/api/properties/search?${params.toString()}`,
          { signal: controller.signal },
        )
        const data: unknown = await response.json()

        if (
          !response.ok ||
          !isRecord(data) ||
          !Array.isArray(data.results) ||
          !data.results.every(isSimilarProperty)
        ) {
          throw new Error('Similar property search failed.')
        }

        const recommendations = data.results
          .filter((property) => property.id !== saved.property_id)
          .slice(0, MAX_SIMILAR)

        if (active) {
          setResults(recommendations)
          setStatus('ready')
        }
      } catch {
        if (active && !controller.signal.aborted) {
          setStatus('error')
        }
      }
    }

    void loadSimilarProperties()

    return () => {
      active = false
      controller.abort()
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
