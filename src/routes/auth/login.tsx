import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { AuthForm } from '../../components/auth/AuthForm'
import { getUser, signIn } from '../../lib/auth/session'

export const Route = createFileRoute('/auth/login')({
  // Already signed in: skip the form.
  beforeLoad: async () => {
    if (await getUser()) throw redirect({ to: '/dashboard' })
  },
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()

  return (
    <AuthForm
      title="Sign in"
      submitLabel="Sign in"
      passwordAutoComplete="current-password"
      onSubmit={async (email, password) => {
        const result = await signIn({ data: { email, password } })
        if (!result.ok) return { error: result.error }
        await navigate({ to: '/dashboard' })
        return {}
      }}
      footer={
        <>
          New sponsor?{' '}
          <Link to="/auth/signup" className="font-semibold text-[var(--lagoon-deep)]">
            Create an account
          </Link>
        </>
      }
    />
  )
}
