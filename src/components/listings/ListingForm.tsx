import { useId } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { CURRENCIES, LISTING_STATUSES, PROPERTY_TYPES } from '../../lib/listings/schema'
import type { FieldErrors, ListingField } from '../../lib/listings/schema'
import { LISTING_STATUS_LABELS, PROPERTY_TYPE_LABELS } from '../../lib/labels'

/**
 * Every field the create schema (src/lib/listings/schema.ts) accepts, as the
 * strings a form produces. The server function validates and converts them.
 */
export type ListingFormValues = Record<ListingField, string>

export type ListingFormProps = {
  onSubmit: (values: ListingFormValues) => void | Promise<void>
  submitLabel?: string
  /** A problem with the whole form, such as "You must be signed in". */
  errorMessage?: string | null
  /** Per-field messages from the server's validation. */
  fieldErrors?: FieldErrors
  isSubmitting?: boolean
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-[var(--line)] bg-[var(--surface-strong)] px-3 py-2 text-[var(--sea-ink)]'

type FieldProps = {
  name: ListingField
  label: string
  required?: boolean | undefined
  hint?: string | undefined
  error?: string | undefined
  children: (props: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode
}

function Field({ name, label, required, hint, error, children }: FieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

  return (
    <div data-field={name}>
      <label htmlFor={id} className="text-sm font-medium text-[var(--sea-ink)]">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {children({ id, describedBy: describedBy || undefined, invalid: Boolean(error) })}
      {hint ? (
        <p id={hintId} className="m-0 mt-1 text-xs text-[var(--sea-ink-soft)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="m-0 mt-1 text-sm font-medium text-[#b42318]">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Form for a new listing. Presentational: it collects values and reports them
 * through onSubmit. It holds no client, reads no environment and never sets an
 * owner; ownership is stamped by the server from the session.
 */
export function ListingForm({
  onSubmit,
  submitLabel = 'Save listing',
  errorMessage = null,
  fieldErrors = {},
  isSubmitting = false,
}: ListingFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const read = (name: ListingField) => String(data.get(name) ?? '')

    void onSubmit({
      title: read('title'),
      property_type: read('property_type'),
      street: read('street'),
      unit: read('unit'),
      city: read('city'),
      region: read('region'),
      postal_code: read('postal_code'),
      country: read('country'),
      asking_price: read('asking_price'),
      currency: read('currency'),
      status: read('status'),
      summary: read('summary'),
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid max-w-2xl gap-4 rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-4"
    >
      <div aria-live="polite">
        {errorMessage ? (
          <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
            {errorMessage}
          </p>
        ) : null}
      </div>

      <fieldset disabled={isSubmitting} className="m-0 grid min-w-0 gap-4 border-0 p-0">
        <Field name="title" label="Title" required error={fieldErrors.title}>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="title"
              type="text"
              autoComplete="off"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>

        <Field
          name="property_type"
          label="Property type"
          required
          error={fieldErrors.property_type}
        >
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              name="property_type"
              defaultValue=""
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            >
              <option value="" disabled>
                Select a type
              </option>
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {PROPERTY_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field name="street" label="Street address" required error={fieldErrors.street}>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="street"
              type="text"
              autoComplete="off"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>

        <Field name="unit" label="Unit or suite" error={fieldErrors.unit}>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="unit"
              type="text"
              autoComplete="off"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>

        <Field name="city" label="City" required error={fieldErrors.city}>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="city"
              type="text"
              autoComplete="off"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field name="region" label="State or region" error={fieldErrors.region}>
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="region"
                type="text"
                autoComplete="off"
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={inputClass}
              />
            )}
          </Field>
          <Field name="postal_code" label="Postal code" error={fieldErrors.postal_code}>
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="postal_code"
                type="text"
                autoComplete="off"
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={inputClass}
              />
            )}
          </Field>
          <Field name="country" label="Country" error={fieldErrors.country}>
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="country"
                type="text"
                defaultValue="US"
                autoComplete="off"
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={inputClass}
              />
            )}
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            name="asking_price"
            label="Asking price"
            hint="Optional. Numbers only, up to 2 decimal places."
            error={fieldErrors.asking_price}
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="asking_price"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={inputClass}
              />
            )}
          </Field>
          <Field name="currency" label="Currency" error={fieldErrors.currency}>
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                name="currency"
                defaultValue="USD"
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={inputClass}
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <Field name="status" label="Status" error={fieldErrors.status}>
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              name="status"
              defaultValue="draft"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            >
              {LISTING_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {LISTING_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field name="summary" label="Description" error={fieldErrors.summary}>
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              name="summary"
              rows={4}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>
      </fieldset>

      <button type="submit" disabled={isSubmitting} className="dash-button justify-self-start">
        {isSubmitting ? 'Saving...' : submitLabel}
      </button>
    </form>
  )
}
