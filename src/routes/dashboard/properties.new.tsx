import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ListingForm } from '../../components/listings/ListingForm'
import type { ListingFormValues } from '../../components/listings/ListingForm'
import type { FieldErrors } from '../../lib/listings/schema'
import { createListing } from '../../server/listings'

// Create flow for /dashboard/properties/new.
//
// There is no owner field anywhere on this page, and nothing in the URL or the
// form can set one. createListing (src/server/listings.ts) runs on the server,
// checks who is signed in, stamps owner_id from that session, and inserts with
// the user-scoped Supabase client. The database's INSERT policy then requires
// owner_id = auth.uid() as well, so a forged owner would be rejected even if
// this code were wrong.
//
// Success is shown only after the server confirms the insert (result.ok). Any
// failure keeps the visitor on this page with a visible error.
//
// This route is a child of src/routes/dashboard/properties.tsx (the dot in the
// file name nests it), which hands over to this page through its <Outlet />.
export const Route = createFileRoute('/dashboard/properties/new')({
  component: NewPropertyPage,
})

function NewPropertyPage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  async function handleSubmit(values: ListingFormValues) {
    setIsSubmitting(true)
    setErrorMessage(null)
    setFieldErrors({})
    try {
      const result = await createListing({ data: values })
      if (!result.ok) {
        setErrorMessage(result.error)
        setFieldErrors(result.fieldErrors ?? {})
        return
      }
      // Only after a confirmed insert.
      await navigate({ to: '/dashboard/properties' })
    } catch {
      setErrorMessage('Could not reach the server. Check your connection and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-xl font-semibold text-[var(--sea-ink)]">Add a property</h2>
        <Link to="/dashboard/properties" className="text-sm font-semibold dash-link">
          Back to properties
        </Link>
      </div>
      <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
        New properties are saved to your account only. The database checks the owner, not just this
        page.
      </p>
      <ListingForm
        onSubmit={handleSubmit}
        submitLabel="Create property"
        errorMessage={errorMessage}
        fieldErrors={fieldErrors}
        isSubmitting={isSubmitting}
      />
    </section>
  )
}
