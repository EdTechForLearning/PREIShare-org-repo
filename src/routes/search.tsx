import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { SavePropertyButton } from '../components/listings/SavePropertyButton'
import { getUser } from '../lib/auth/session'
import { PROPERTY_TYPE_LABELS } from '../lib/labels'
// Type only: erased at build time, so no server code reaches the browser.
import type { PropertyMatch } from '../lib/property-search'

/**
 * Semantic search over the signed-in user's own listings.
 * Contract: docs/match-properties-contract.md, section 7.
 *
 * Signed-out visitors are sent to /login before anything renders. That is page-level
 * UX: the API route repeats the check, and Row Level Security in the database is what
 * actually limits the results to the signed-in user's own listings.
 *
 * This page only DISPLAYS what the server returns. It never re-sorts the list, never
 * computes or rounds a score into something else, and never filters results. The order
 * and the `similarity` number come from the database function through the API route.
 */
export const Route = createFileRoute('/search')({
  beforeLoad: async () => {
    if (!(await getUser())) throw redirect({ to: '/login' })
  },
  component: SearchPage,
})

type Status = 'idle' | 'loading' | 'error' | 'done'

const SNIPPET_LENGTH = 160
const inputClass =
  'mt-1 block w-full rounded-lg border border-[var(--line)] bg-[var(--surface-strong)] px-3 py-2 text-[var(--sea-ink)]'

function snippet(text: string | null): string {
  if (!text) return 'No description.'
  return text.length > SNIPPET_LENGTH ? `${text.slice(0, SNIPPET_LENGTH).trimEnd()}…` : text
}

function SearchPage() {
  const navigate = useNavigate()
  const inputId = useId()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [results, setResults] = useState<PropertyMatch[]>([])
  const [searchedFor, setSearchedFor] = useState('')
  const [message, setMessage] = useState('')
  // The request in flight. A newer search cancels it, so a slow old answer can never
  // replace the answer to what was typed last.
  const inFlight = useRef<AbortController | null>(null)

  useEffect(() => () => inFlight.current?.abort(), [])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const text = query.trim()
    if (text === '') {
      setResults([])
      setStatus('error')
      setMessage('Type what you are looking for.')
      return
    }

    inFlight.current?.abort()
    const controller = new AbortController()
    inFlight.current = controller
    setStatus('loading')
    setMessage('')

    try {
      const response = await fetch('/api/properties/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text }),
        signal: controller.signal,
      })
      if (response.status === 401) {
        await navigate({ to: '/login' })
        return
      }
      const data = (await response.json().catch(() => null)) as {
        query?: string
        results?: PropertyMatch[]
        error?: string
      } | null

      if (!response.ok || !data || !Array.isArray(data.results)) {
        setResults([])
        setStatus('error')
        setMessage(data?.error ?? 'Search is not available right now. Please try again in a moment.')
        return
      }
      // Shown exactly as received: same order, same scores.
      setResults(data.results)
      setSearchedFor(data.query ?? text)
      setStatus('done')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return // replaced by a newer search
      setResults([])
      setStatus('error')
      setMessage('Could not reach the server. Check your connection and try again.')
    }
  }

  const loading = status === 'loading'

  return (
    <main className="mx-auto grid max-w-2xl gap-4 px-4 py-8">
      <p className="m-0 flex items-baseline justify-between gap-3">
        <span className="text-lg font-extrabold text-[var(--sea-ink)]">PREIshare</span>
        <Link to="/dashboard" className="text-sm">
          Back to dashboard
        </Link>
      </p>

      <section className="rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-5">
        <h1 className="m-0 text-xl font-bold text-[var(--sea-ink)]">Search your listings</h1>
        <p className="m-0 mt-2 text-sm text-[var(--sea-ink-soft)]">
          Describe the property you want in your own words. The search matches meaning, not just
          keywords, and covers your own listings only.
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-4 grid gap-3">
          <div>
            <label htmlFor={inputId} className="text-sm font-medium text-[var(--sea-ink)]">
              What are you looking for?
            </label>
            <input
              id={inputId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={1000}
              placeholder="quiet cabin near water with good rental upside"
              className={inputClass}
            />
            <p className="m-0 mt-1 text-xs text-[var(--sea-ink-soft)]">
              Try: “family-friendly home close to good schools” or “downtown condo walkable to
              restaurants”.
            </p>
          </div>
          <div>
            <button type="submit" disabled={loading} className="dash-button">
              {loading ? 'Searching…' : 'Search'}
            </button>
          </div>
        </form>
      </section>

      <div aria-live="polite" aria-busy={loading}>
        {loading ? <p className="m-0 text-sm text-[var(--sea-ink-soft)]">Searching…</p> : null}

        {status === 'error' ? (
          <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
            {message}
          </p>
        ) : null}

        {status === 'done' && results.length === 0 ? (
          <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
            No close matches. Try describing the property in different words. The search only
            covers your own listings that have been prepared for search.
          </p>
        ) : null}

        {status === 'done' && results.length > 0 ? (
          <>
            <p className="m-0 mb-3 text-sm text-[var(--sea-ink-soft)]">
              {results.length} result{results.length === 1 ? '' : 's'} for “{searchedFor}”, best
              match first. The score comes from the server: higher means a closer match.
            </p>
            <ol className="m-0 grid list-none gap-3 p-0">
              {results.map((match) => (
                <li
                  key={match.id}
                  className="rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-4"
                >
                  <h2 className="m-0 text-base font-bold text-[var(--sea-ink)]">{match.title}</h2>
                  <p className="m-0 mt-1 text-xs text-[var(--sea-ink-soft)]">
                    {[
                      PROPERTY_TYPE_LABELS[match.property_type],
                      [match.city, match.region].filter(Boolean).join(', '),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <p className="m-0 mt-2 text-sm text-[var(--sea-ink)]">{snippet(match.summary)}</p>
                  <p className="m-0 mt-2 text-sm font-semibold text-[var(--sea-ink)]">
                    Similarity score: {match.similarity.toFixed(3)}
                  </p>
                  <div className="mt-3">
                    <SavePropertyButton propertyId={match.id} initiallySaved={false} />
                  </div>
                </li>
              ))}
            </ol>
          </>
        ) : null}
      </div>
    </main>
  )
}
