import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { AuthForm } from '../../components/auth/AuthForm'
import { getUser, signUp } from '../../lib/auth/session'

export const Route = createFileRoute('/auth/signup')({
  // Already signed in: skip the form.
  beforeLoad: async () => {
    if (await getUser()) throw redirect({ to: '/dashboard' })
  },
  component: SignupPage,
})

function SignupPage() {
  const navigate = useNavigate()

  return (
    <AuthForm
      title="Create your sponsor account"
      submitLabel="Create account"
      passwordAutoComplete="new-password"
      passwordHint="At least 8 characters."
      onSubmit={async (email, password) => {
        const result = await signUp({ data: { email, password } })
        if (!result.ok) return { error: result.error }
        if (result.needsEmailConfirmation) {
          return { notice: 'Account created. Check your email to confirm it, then sign in.' }
        }
        await navigate({ to: '/dashboard' })
        return {}
      }}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/auth/login" className="font-semibold text-[var(--lagoon-deep)]">
            Sign in
          </Link>
        </>
      }
    />
  )
}
