import { PROPERTY_TYPE_LABELS } from '../../lib/labels'
// Type only: erased at build time, so no server code reaches the browser.
import type { PropertyMatch } from '../../lib/property-search'
import { SavePropertyButton } from '../listings/SavePropertyButton'

const SNIPPET_LENGTH = 160

function snippet(text: string | null): string {
  if (!text) return 'No description.'
  return text.length > SNIPPET_LENGTH ? `${text.slice(0, SNIPPET_LENGTH).trimEnd()}…` : text
}

/**
 * Draws the matches the search API returned, in the order and with the scores it
 * returned them. It never re-sorts, filters or rounds. Each match gets a
 * SavePropertyButton for its own property id; the button does the save and remove work.
 */
export function SearchResults({ results }: { results: PropertyMatch[] }) {
  return (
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
  )
}
