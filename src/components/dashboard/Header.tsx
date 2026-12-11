import { useState } from 'react'
import { useNavigate, useRouteContext, useRouterState } from '@tanstack/react-router'
import { signOut } from '../../lib/auth/session'
import { getPageTitle } from '../layout/navConfig'

/**
 * Top bar: PREIshare name, the current page title (looked up from navConfig
 * by URL), and who is signed in with a Sign out button.
 *
 * This is the page's only <h1>. Dashboard page files do not render their own,
 * or every page would show the same heading twice.
 *
 * The user comes from the dashboard layout route's context (its beforeLoad
 * session check), so Header never talks to Supabase. Sign out calls the server
 * function, which clears the session cookie, then goes to the login page.
 */
export function Header() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const user = useRouteContext({ from: '/dashboard', select: (context) => context.user })
  const navigate = useNavigate()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSignOut() {
    setPending(true)
    setError('')
    try {
      const result = await signOut()
      if (!result.ok) {
        setError('Could not sign out. Try again.')
        return
      }
      await navigate({ to: '/login' })
    } catch {
      setError('Could not sign out. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <header className="dashboard-header">
      <div>
        <p className="header-brand">PREIshare</p>
        <h1 className="header-title">{getPageTitle(pathname)}</h1>
      </div>
      <div className="header-user">
        <p className="header-user-email">{user.email ?? 'Signed in'}</p>
        <button type="button" className="header-signout" onClick={handleSignOut} disabled={pending}>
          {pending ? 'Signing out...' : 'Sign out'}
        </button>
        {error ? (
          <p role="alert" className="header-user-error">
            {error}
          </p>
        ) : null}
      </div>
    </header>
  )
}
