import { Link, createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getUser } from '../../lib/auth/session'
import { formatDate, formatMoney } from '../../lib/format'
import { LISTING_STATUS_LABELS, PROPERTY_TYPE_LABELS } from '../../lib/labels'
import { createServerSupabaseClient } from '../../lib/supabase.server'
import type { PropertyListingRow } from '../../lib/supabase/types'

// The columns a list row needs, taken from the property_listings migration and
// docs/data-model-and-rls-matrix.md. Not select('*'): owner_id and the long
// summary are not sent to the page.
const LIST_COLUMNS =
  'id, title, property_type, street, city, region, asking_price, currency, status, created_at'

export type PropertyListItem = Pick<
  PropertyListingRow,
  | 'id'
  | 'title'
  | 'property_type'
  | 'street'
  | 'city'
  | 'region'
  | 'asking_price'
  | 'currency'
  | 'status'
  | 'created_at'
>

type LoadResult = { properties: PropertyListItem[]; error: string | null }

/**
 * Runs only on the server. It uses the server Supabase client (anon key plus
 * the sponsor's session cookie), so Postgres sees the request as that sponsor
 * and Row Level Security decides which rows come back. The owner filter below
 * is defense in depth and a good index use; the policy is the control, and it
 * would return the same rows without it.
 *
 * The dashboard layout already redirects signed-out visitors. The user check
 * here is a second line in case a session ends between the two calls.
 */
const loadSponsorProperties = createServerFn({ method: 'GET' }).handler(
  async (): Promise<LoadResult> => {
    const user = await getUser()
    if (!user) throw redirect({ to: '/login' })

    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('property_listings')
      .select(LIST_COLUMNS)
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      // Log the Postgres error code only. The page gets a safe message.
      console.error('loadSponsorProperties failed', error.code ?? 'unknown')
      return { properties: [], error: 'Could not load your properties. Try again.' }
    }
    return { properties: data as PropertyListItem[], error: null }
  },
)

// The list page for /dashboard/properties. src/routes/dashboard/properties.tsx is
// the layout above it, and properties.new.tsx is the form beside it. Keeping the
// list's loader here means it runs only when the list is shown, and again each
// time the visitor comes back to it, so a property just created appears.
export const Route = createFileRoute('/dashboard/properties/')({
  loader: () => loadSponsorProperties(),
  pendingMs: 200,
  pendingComponent: PropertiesLoading,
  errorComponent: PropertiesFailed,
  component: PropertiesPage,
})

function RetryButton() {
  const router = useRouter()
  return (
    <button type="button" onClick={() => void router.invalidate()} className="dash-button">
      Try again
    </button>
  )
}

function PropertiesLoading() {
  return (
    <section className="grid gap-4" aria-busy="true">
      <h2 className="m-0 text-xl font-semibold text-[var(--sea-ink)]">Your properties</h2>
      <p role="status" className="m-0 text-sm text-[var(--sea-ink-soft)]">
        Loading your properties...
      </p>
    </section>
  )
}

function PropertiesFailed() {
  return (
    <section className="grid gap-4">
      <h2 className="m-0 text-xl font-semibold text-[var(--sea-ink)]">Your properties</h2>
      <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
        Could not load your properties. Check your connection and try again.
      </p>
      <div>
        <RetryButton />
      </div>
    </section>
  )
}

function PropertiesPage() {
  const { properties, error } = Route.useLoaderData()

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 className="m-0 text-xl font-semibold text-[var(--sea-ink)]">Your properties</h2>
          <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
            Only listings that belong to your account. The database enforces this, not just this
            page.
          </p>
        </div>
        <Link to="/dashboard/properties/new" className="dash-button">
          Add property
        </Link>
      </div>

      {error ? (
        <div className="grid gap-3">
          <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
            {error}
          </p>
          <div>
            <RetryButton />
          </div>
        </div>
      ) : null}

      {!error && properties.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-4">
          <p className="m-0 text-base font-semibold text-[var(--sea-ink)]">No properties yet</p>
          <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
            When you add a listing, it will show up here, for your account only.
          </p>
        </div>
      ) : null}

      {properties.length > 0 ? (
        <ul className="m-0 list-none rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-0">
          {properties.map((property) => (
            <li
              key={property.id}
              className="flex flex-col gap-1 border-t border-[var(--line)] px-4 py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="m-0 font-semibold text-[var(--sea-ink)]">{property.title}</p>
                <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
                  {[property.street, property.city, property.region].filter(Boolean).join(', ')}
                </p>
                <p className="m-0 text-xs text-[var(--sea-ink-soft)]">
                  {PROPERTY_TYPE_LABELS[property.property_type]}
                  {property.asking_price === null
                    ? ''
                    : ` · ${formatMoney(property.asking_price, property.currency)}`}
                  {` · Added ${formatDate(property.created_at)}`}
                </p>
              </div>
              <span className="text-xs font-medium uppercase tracking-wide text-[var(--sea-ink-soft)]">
                {LISTING_STATUS_LABELS[property.status]}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
