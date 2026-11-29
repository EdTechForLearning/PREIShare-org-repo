import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/dashboard/')({
  component: DashboardHome,
})

function DashboardHome() {
  return (
    <section aria-labelledby="dashboard-home-heading">
      <h2 id="dashboard-home-heading" className="text-xl font-semibold">
        Dashboard home (placeholder)
      </h2>
      <p className="mt-2 max-w-prose">
        Temporary page. Portfolio metrics and recent activity will appear here
        in a later step.
      </p>
    </section>
  )
}
