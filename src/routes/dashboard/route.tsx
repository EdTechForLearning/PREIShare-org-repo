import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { AppShell } from '../../components/dashboard/AppShell'
import { getUser } from '../../lib/auth/session'

/**
 * Parent layout route for every /dashboard/* page.
 *
 * beforeLoad runs before the layout or any child renders, on the first load
 * and on every in-app navigation. It asks the server who is signed in and sends
 * everyone else to the login page, so every child path inherits the gate. The
 * user is passed down in the route context for the header.
 *
 * This guard is page-level UX. What protects the data is Row Level Security in
 * the database (docs/data-model/property-listings-schema.md).
 *
 * Child routes in src/routes/dashboard/ render where <Outlet /> sits, inside
 * AppShell's main region.
 */
export const Route = createFileRoute('/dashboard')({
  beforeLoad: async () => {
    const user = await getUser()
    if (!user) throw redirect({ to: '/auth/login' })
    return { user }
  },
  component: DashboardLayout,
})

function DashboardLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}
