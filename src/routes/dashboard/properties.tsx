import { Outlet, createFileRoute } from '@tanstack/react-router'

// Layout for everything under /dashboard/properties. It renders only the child
// route that matches: the list (properties.index.tsx) or the new-property form
// (properties.new.tsx). It has no loader or data of its own, so it adds no
// queries and cannot break either page. The sign-in guard is the dashboard
// layout above it (src/routes/dashboard.tsx).
export const Route = createFileRoute('/dashboard/properties')({
  component: () => <Outlet />,
})
