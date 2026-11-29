import { useEffect, useId, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { NavItems } from './NavItems'

type MobileNavProps = {
  brandLabel?: string
}

/**
 * Phone-width navigation (below 768px): a bar with the brand and a toggle
 * button. The links appear only while the menu is open.
 *
 * Owns the open/closed state. dashboard.css hides this component from 768px
 * up, where Sidebar takes over. The links come from NavItems (navConfig), the
 * same list Sidebar shows.
 */
export function MobileNav({ brandLabel = 'PREIshare' }: MobileNavProps) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  // The shell stays mounted across dashboard pages, so close the menu after navigating.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <div className="mobile-nav">
      <div className="mobile-nav-bar">
        <div className="sidebar-brand">{brandLabel}</div>
        <button
          type="button"
          className="mobile-nav-toggle"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? 'Close menu' : 'Open menu'}
        </button>
      </div>
      <div id={menuId}>{open ? <NavItems /> : null}</div>
    </div>
  )
}
