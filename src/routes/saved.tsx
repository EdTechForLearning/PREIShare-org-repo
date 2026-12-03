import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { AppShell } from '../components/dashboard/AppShell'
import MoreLikeThis from '../components/saved/MoreLikeThis'
import { getUser } from '../lib/auth/session'
import { listSavedProperties } from '../server/saved-properties'
import type { SavedProperty } from '../types/saved-property'

type SavedPageData = {
  saved: SavedProperty[]
}

export const Route = createFileRoute('/saved')({
  beforeLoad: async () => {
    const user = await getUser()
    if (!user) {
      throw redirect({ to: '/login' })
    }
  },
  loader: async (): Promise<SavedPageData> => {
    const result = await listSavedProperties()
    if (!result.ok) {
      throw new Error(result.error)
    }

    return { saved: result.items }
  },
  errorComponent: SavedError,
  component: SavedPropertiesPage,
})

function SavedError() {
  return (
    <AppShell>
      <section>
        <p role="alert">We could not load your shortlist. Please try again.</p>
      </section>
    </AppShell>
  )
}

function SavedPropertiesPage() {
  const { saved } = Route.useLoaderData()

  return (
    <AppShell>
      <section aria-labelledby="saved-properties-heading" className="space-y-6">
        <header>
          <h1
            id="saved-properties-heading"
            className="text-2xl font-bold text-[var(--sea-ink)]"
          >
            Saved properties
          </h1>
        </header>

        {saved.length === 0 ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-[var(--sea-ink-soft)]">
              You have not saved any properties yet.
            </p>
            <Link
              to="/search"
              className="inline-block rounded-lg bg-[var(--lagoon-deep)] px-4 py-2 text-sm font-semibold text-white no-underline transition hover:opacity-90"
            >
              Search properties
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {saved.map((property) => {
              const { title, description, location } = property.listing
              const hasListingDetails = Boolean(title || description || location)

              return (
                <li
                  key={property.id}
                  className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <article className="space-y-2">
                    {title ? (
                      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                    ) : null}
                    {description ? (
                      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                        {description}
                      </p>
                    ) : null}
                    {location ? (
                      <p className="text-sm font-medium text-slate-700">{location}</p>
                    ) : null}
                    {!hasListingDetails ? (
                      <p className="text-sm text-slate-600">
                        Listing details are unavailable.
                      </p>
                    ) : null}
                  </article>
                  <MoreLikeThis saved={property} />
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </AppShell>
  )
}
