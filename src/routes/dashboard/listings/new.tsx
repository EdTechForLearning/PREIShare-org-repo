import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ListingForm } from '../../../components/listings/ListingForm'
import type { ListingFormValues } from '../../../components/listings/ListingForm'
import type { FieldErrors } from '../../../lib/listings/schema'
import { createListing } from '../../../server/listings'

export const Route = createFileRoute('/dashboard/listings/new')({
  component: NewListingPage,
})

function NewListingPage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  async function handleSubmit(values: ListingFormValues) {
    setIsSubmitting(true)
    setErrorMessage(null)
    setFieldErrors({})
    try {
      // The server validates, takes the owner from the session and saves.
      const result = await createListing({ data: values })
      if (!result.ok) {
        setErrorMessage(result.error)
        setFieldErrors(result.fieldErrors ?? {})
        return
      }
      await navigate({ to: '/dashboard/listings' })
    } catch {
      setErrorMessage('Could not reach the server. Check your connection and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-xl font-semibold text-[var(--sea-ink)]">Add a property listing</h2>
        <Link to="/dashboard/listings" className="text-sm font-semibold dash-link">
          Back to listings
        </Link>
      </div>
      <ListingForm
        onSubmit={handleSubmit}
        submitLabel="Create listing"
        errorMessage={errorMessage}
        fieldErrors={fieldErrors}
        isSubmitting={isSubmitting}
      />
    </section>
  )
}
