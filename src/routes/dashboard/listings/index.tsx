import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { ListingCard } from '../../../components/listings/ListingCard'
import { listMyListings } from '../../../server/listings'

const buttonClass = 'dash-button'

export const Route = createFileRoute('/dashboard/listings/')({
  // Runs on the server for the signed-in sponsor. Real rows from Postgres;
  // there is no mock array here.
  loader: () => listMyListings(),
  // Shown if the load takes more than a moment.
  pendingMs: 200,
  pendingComponent: ListingsLoading,
  // Shown if the loader throws (for example, the network drops).
  errorComponent: ListingsFailed,
  component: ListingsPage,
})

function PageHeading() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="m-0 text-xl font-semibold text-[var(--sea-ink)]">Your property listings</h2>
      <Link to="/dashboard/listings/new" className={buttonClass}>
        Add listing
      </Link>
    </div>
  )
}

function ListingsLoading() {
  return (
    <section className="grid gap-4" aria-busy="true">
      <PageHeading />
      <p role="status" className="m-0 text-sm text-[var(--sea-ink-soft)]">
        Loading your listings...
      </p>
    </section>
  )
}

function RetryButton() {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={() => void router.invalidate()}
      className="min-h-11 cursor-pointer rounded-lg border border-[var(--line)] bg-[var(--surface-strong)] px-4 text-sm font-semibold text-[var(--sea-ink)]"
    >
      Try again
    </button>
  )
}

function ListingsFailed() {
  return (
    <section className="grid gap-4">
      <PageHeading />
      <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
        Could not load your listings. Check your connection and try again.
      </p>
      <div>
        <RetryButton />
      </div>
    </section>
  )
}

function ListingsPage() {
  const result = Route.useLoaderData()

  if (!result.ok) {
    return (
      <section className="grid gap-4">
        <PageHeading />
        <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
          {result.error}
        </p>
        <div>
          <RetryButton />
        </div>
      </section>
    )
  }

  if (result.listings.length === 0) {
    return (
      <section className="grid gap-4">
        <PageHeading />
        <div className="rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-4">
          <p className="m-0 text-base font-semibold text-[var(--sea-ink)]">No properties yet</p>
          <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
            Add your first listing to get started. It will appear here once it is saved.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="grid gap-4">
      <PageHeading />
      <ul className="dash-card-grid m-0 list-none p-0">
        {result.listings.map((listing) => (
          <li key={listing.id}>
            <ListingCard listing={listing} />
          </li>
        ))}
      </ul>
    </section>
  )
}
