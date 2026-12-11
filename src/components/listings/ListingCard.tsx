import { useId } from 'react'
import { formatDate, formatMoney } from '../../lib/format'
import { LISTING_STATUS_LABELS, PROPERTY_TYPE_LABELS } from '../../lib/labels'
import type { PropertyListingRow } from '../../lib/supabase/types'
import { SavePropertyButton } from './SavePropertyButton'

export type ListingCardProps = {
  listing: Pick<
    PropertyListingRow,
    | 'id'
    | 'title'
    | 'summary'
    | 'property_type'
    | 'street'
    | 'unit'
    | 'city'
    | 'region'
    | 'postal_code'
    | 'asking_price'
    | 'currency'
    | 'status'
    | 'created_at'
  >
  /** Whether this listing is already on the investor's shortlist. The page that renders the card supplies it. */
  initiallySaved?: boolean
}

/**
 * One of the sponsor's listings. Props in, markup out. The card itself reads no
 * environment, calls no server function and holds no client. All save and remove
 * work lives in SavePropertyButton.
 */
export function ListingCard({ listing, initiallySaved = false }: ListingCardProps) {
  const headingId = useId()
  const streetLine = [listing.street, listing.unit].filter(Boolean).join(', ')
  const placeLine = [listing.city, [listing.region, listing.postal_code].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ')

  return (
    <article
      aria-labelledby={headingId}
      className="rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-4"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={headingId} className="m-0 text-base font-semibold text-[var(--sea-ink)]">
          {listing.title}
        </h3>
        <p className="m-0 shrink-0 text-xs font-medium uppercase tracking-wide text-[var(--sea-ink-soft)]">
          {LISTING_STATUS_LABELS[listing.status]}
        </p>
      </div>

      <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
        {PROPERTY_TYPE_LABELS[listing.property_type]}
      </p>

      <p className="m-0 mt-2 text-2xl font-semibold text-[var(--sea-ink)]">
        {listing.asking_price === null
          ? 'Price not set'
          : formatMoney(listing.asking_price, listing.currency)}
      </p>

      <p className="m-0 mt-2 text-sm text-[var(--sea-ink)]">{streetLine}</p>
      <p className="m-0 text-sm text-[var(--sea-ink)]">{placeLine}</p>

      {listing.summary ? (
        <p className="m-0 mt-2 text-sm text-[var(--sea-ink-soft)]">{listing.summary}</p>
      ) : null}

      <p className="m-0 mt-3 text-xs text-[var(--sea-ink-soft)]">
        Added {formatDate(listing.created_at)}
      </p>

      <div className="mt-3">
        <SavePropertyButton propertyId={listing.id} initiallySaved={initiallySaved} />
      </div>
    </article>
  )
}
