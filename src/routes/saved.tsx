import { Link, createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { SavePropertyButton } from '../components/listings/SavePropertyButton'
import { MoreLikeThis } from '../components/saved/MoreLikeThis'
import { getUser } from '../lib/auth/session'
import { listMyListings } from '../server/listings'
import { listSavedProperties } from '../server/saved-properties'
import type { SavedProperty } from '../types/saved-property'

/**
 * The signed-in investor's private shortlist.
 *
 * Who may open it: beforeLoad asks the server who is signed in and redirects everyone
 * else to /login before the loader runs, the same way the dashboard does. That is
 * page-level UX. What actually limits the rows is the session inside the server
 * functions and Row Level Security on saved_properties.
 *
 * The owner is never read from the address. There is no search parameter and no
 * path segment for a user id, so nobody can ask for a shortlist that is not theirs.
 *
 * The saved rows hold only ids. The title and place shown here come from the existing
 * listMyListings call, matched by property id, so this route runs no query of its own.
 */
export const Route = createFileRoute('/saved')({
  beforeLoad: async () => {
    if (!(await getUser())) throw redirect({ to: '/login' })
  },
  loader: async (): Promise<{ saved: SavedProperty[] }> => {
    const [savedResult, listingsResult] = await Promise.all([listSavedProperties(), listMyListings()])
    if (!savedResult.ok || !listingsResult.ok) {
      // Shown by errorComponent. The server messages stay out of the page.
      throw new Error('Could not load the shortlist')
    }

    const listingById = new Map(listingsResult.listings.map((listing) => [listing.id, listing]))
    const saved: SavedProperty[] = []
    for (const row of savedResult.items) {
      const listing = listingById.get(row.property_id)
      // A saved row whose listing can no longer be read is left out rather than guessed at.
      if (!listing) continue
      saved.push({
        ...row,
        listing: {
          title: listing.title,
          summary: listing.summary,
          city: listing.city,
          region: listing.region,
        },
      })
    }
    return { saved }
  },
  errorComponent: SavedError,
  component: SavedPage,
})

function PageTop() {
  return (
    <p className="m-0 flex items-baseline justify-between gap-3">
      <span className="text-lg font-extrabold text-[var(--sea-ink)]">PREIshare</span>
      <Link to="/dashboard" className="text-sm">
        Back to dashboard
      </Link>
    </p>
  )
}

function SavedPage() {
  const { saved } = Route.useLoaderData()
  const router = useRouter()
  // After a remove, run the loader again so the row leaves the page without a reload.
  const refreshList = () => void router.invalidate()

  return (
    <main className="mx-auto grid max-w-2xl gap-4 px-4 py-8">
      <PageTop />
      <h1 className="m-0 text-xl font-bold text-[var(--sea-ink)]">Saved properties</h1>

      {saved.length === 0 ? (
        <section className="rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-5">
          <p className="m-0 text-sm text-[var(--sea-ink)]">You have not saved any properties yet.</p>
          <p className="m-0 mt-2 text-sm">
            <Link to="/search">Search your listings</Link> and save the ones you want to keep.
          </p>
        </section>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {saved.map((item) => (
            <li
              key={item.id}
              className="grid gap-3 rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-4"
            >
              <div>
                <h2 className="m-0 text-base font-bold text-[var(--sea-ink)]">{item.listing.title}</h2>
                <p className="m-0 mt-1 text-xs text-[var(--sea-ink-soft)]">
                  {[item.listing.city, item.listing.region].filter(Boolean).join(', ')}
                </p>
              </div>
              <SavePropertyButton
                propertyId={item.property_id}
                initiallySaved
                onRemoved={refreshList}
              />
              <MoreLikeThis saved={item} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

function SavedError() {
  return (
    <main className="mx-auto grid max-w-2xl gap-4 px-4 py-8">
      <PageTop />
      <h1 className="m-0 text-xl font-bold text-[var(--sea-ink)]">Saved properties</h1>
      <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
        We could not load your shortlist. Please try again.
      </p>
    </main>
  )
}
