import { useId, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

export type AuthFormResult = { error?: string; notice?: string }

type AuthFormProps = {
  title: string
  submitLabel: string
  /** "current-password" for sign-in, "new-password" for sign-up. */
  passwordAutoComplete: 'current-password' | 'new-password'
  /** Hint under the password field, e.g. the minimum length. */
  passwordHint?: string
  /** Runs when the form is submitted. Return an error or a notice to show. */
  onSubmit: (email: string, password: string) => Promise<AuthFormResult>
  footer: ReactNode
}

/**
 * Email and password form shared by the sign-in and sign-up pages. It only
 * collects the two fields and shows what onSubmit returns. It never touches
 * Supabase or any key; the pages call the server functions in lib/auth/session.
 */
export function AuthForm({
  title,
  submitLabel,
  passwordAutoComplete,
  passwordHint,
  onSubmit,
  footer,
}: AuthFormProps) {
  const emailId = useId()
  const passwordId = useId()
  const hintId = useId()
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<AuthFormResult>({})

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')

    setPending(true)
    setResult({})
    try {
      setResult(await onSubmit(email, password))
    } catch (caught) {
      setResult({ error: caught instanceof Error ? caught.message : 'Something went wrong.' })
    } finally {
      setPending(false)
    }
  }

  const inputClass =
    'mt-1 block w-full rounded-lg border border-[var(--line)] bg-[var(--surface-strong)] px-3 py-2 text-[var(--sea-ink)]'

  return (
    <main className="mx-auto grid min-h-screen max-w-md content-center gap-4 px-4 py-8">
      <p className="m-0 text-lg font-extrabold text-[var(--sea-ink)]">PREIshare</p>
      <section className="rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-5">
        <h1 className="m-0 text-xl font-bold text-[var(--sea-ink)]">{title}</h1>

        <form onSubmit={handleSubmit} className="mt-4 grid gap-4">
          <div>
            <label htmlFor={emailId} className="text-sm font-medium text-[var(--sea-ink)]">
              Email
            </label>
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor={passwordId} className="text-sm font-medium text-[var(--sea-ink)]">
              Password
            </label>
            <input
              id={passwordId}
              name="password"
              type="password"
              autoComplete={passwordAutoComplete}
              required
              aria-describedby={passwordHint ? hintId : undefined}
              className={inputClass}
            />
            {passwordHint ? (
              <p id={hintId} className="m-0 mt-1 text-xs text-[var(--sea-ink-soft)]">
                {passwordHint}
              </p>
            ) : null}
          </div>

          <div aria-live="polite">
            {result.error ? (
              <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
                {result.error}
              </p>
            ) : null}
            {result.notice ? (
              <p role="status" className="m-0 text-sm text-[var(--sea-ink)]">
                {result.notice}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={pending}
            className="min-h-11 cursor-pointer rounded-lg border border-[var(--line)] bg-[var(--lagoon-deep)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Please wait...' : submitLabel}
          </button>
        </form>
      </section>
      <p className="m-0 text-sm text-[var(--sea-ink-soft)]">{footer}</p>
    </main>
  )
}
