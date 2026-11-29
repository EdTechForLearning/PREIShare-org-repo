import { useRouterState } from '@tanstack/react-router'
import { getPageTitle } from './navConfig'

/**
 * Top bar: PREIshare name, the current page title (looked up from navConfig
 * by URL), and a static demo-user label.
 *
 * This is the page's only <h1>. Dashboard page files do not render their own,
 * or every page would show the same heading twice.
 *
 * The user label is plain text, not session state: there is no sign-in this
 * sprint, so it has no menu, avatar, or sign-out control.
 */
export function Header() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (
    <header className="dashboard-header">
      <div>
        <p className="header-brand">PREIshare</p>
        <h1 className="header-title">{getPageTitle(pathname)}</h1>
      </div>
      <p className="header-user-placeholder">Demo investor (placeholder, not signed in)</p>
    </header>
  )
}
