import { NavItems } from './NavItems'

type SidebarProps = {
  brandLabel?: string
}

/**
 * Desktop and tablet navigation: a persistent left column from 768px up.
 * dashboard.css hides it below 768px, where MobileNav takes over.
 *
 * Holds no labels or paths of its own: the link list comes from NavItems,
 * which reads navConfig, the same list MobileNav shows.
 */
export function Sidebar({ brandLabel = 'PREIshare' }: SidebarProps) {
  return (
    <div className="dashboard-sidebar">
      <div className="sidebar-brand">{brandLabel}</div>
      <div className="sidebar-nav-region">
        <NavItems />
      </div>
    </div>
  )
}
