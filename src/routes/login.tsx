import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { getUser, signIn } from '../lib/auth/session'

// Redirect rules, and why they cannot loop:
//   signed in and opens /login          -> /dashboard (this file's beforeLoad)
//   signed out and opens /dashboard     -> /login     (the guard in dashboard.tsx)
//   successful sign-in                  -> /dashboard
//   sign-out                            -> /login
// Both guards ask the same server function, getUser(), which verifies the
// session with Supabase. They always agree about who is signed in, so a visitor
// is never sent back and forth between the two pages.
//
// Sign-in runs in a server function (src/lib/auth/session.ts), so this page
// imports no Supabase client and no key, and the session cookie is set by the
// server where page scripts cannot read it.
export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    if (await getUser()) throw redirect({ to: '/dashboard' })
  },
  component: LoginPage,
})

const inputClass =
  'mt-1 block w-full rounded-lg border border-[var(--line)] bg-[var(--surface-strong)] px-3 py-2 text-[var(--sea-ink)]'

function LoginPage() {
  const navigate = useNavigate()
  const emailId = useId()
  const passwordId = useId()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')

    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      const result = await signIn({ data: { email, password } })
      if (!result.ok) {
        setErrorMessage(result.error || 'Sign-in failed. Check your email and password.')
        return
      }
      await navigate({ to: '/dashboard' })
    } catch (caught) {
      setErrorMessage(
        caught instanceof Error ? caught.message : 'Could not sign in. Check your connection.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-md content-center gap-4 px-4 py-8">
      <p className="m-0 text-lg font-extrabold text-[var(--sea-ink)]">PREIshare</p>
      <section className="rounded-xl border border-[var(--line)] bg-[color:var(--dash-card-bg)] p-5">
        <h1 className="m-0 text-xl font-bold text-[var(--sea-ink)]">Sponsor sign in</h1>
        <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
          Sign in to manage the property listings you own.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 grid gap-4">
          <div>
            <label htmlFor={emailId} className="text-sm font-medium text-[var(--sea-ink)]">
              Email
            </label>
            <input
              id={emailId}
              name="email"
              type="email"
              required
              autoComplete="email"
              disabled={isSubmitting}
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
              required
              autoComplete="current-password"
              disabled={isSubmitting}
              className={inputClass}
            />
          </div>

          <div aria-live="polite">
            {errorMessage ? (
              <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
                {errorMessage}
              </p>
            ) : null}
          </div>

          <button type="submit" disabled={isSubmitting} className="dash-button">
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
      <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
        New sponsor?{' '}
        <Link to="/auth/signup" className="font-semibold dash-link">
          Create an account
        </Link>
      </p>
    </main>
  )
}
