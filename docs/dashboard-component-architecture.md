# PREIshare Dashboard: Component Architecture and Responsive Layout Map

**Date:** 2026-11-29
**Audience:** anyone prompting, building or reviewing dashboard components, including people new to React.

## Purpose

The blueprint for the investor dashboard **shell**: which components exist, what each one is responsible for, what inputs ("props") it takes, and how the layout changes with screen width. Later work follows these names and rules. There is no implementation code in this file.

"Props" means the inputs a component receives from its parent. For example, a metric tile receives a label and a value instead of hard-coding "Total value = $543,000".

## Sources and status

- Scope: [preishare-dashboard-requirements.md](preishare-dashboard-requirements.md) (called "the brief")
- URLs and layout files: [dashboard-routing-plan.md](dashboard-routing-plan.md). Navigation labels and paths below are copied from it: Home `/dashboard`, Portfolio `/dashboard/portfolio`, Deals `/dashboard/deals`, Profile `/dashboard/profile`.
- Earlier detail: [component-plan.md](component-plan.md) (the "must not do" rules) and [dashboard-ia.md](dashboard-ia.md).

**These components are already built** in Sprint 3. This file records them as built, and it is the single place that maps the generic names a blueprint usually uses to the names in the code. Where the built design differs from the generic one, section 3 says so and why.

## 1. Layout regions

| Region | Role | Component that owns it | Shown where |
| --- | --- | --- | --- |
| Header | PREIshare name, the current page title (the page's only `<h1>`) and the signed-in sponsor's email with a Sign out button. No user menu or avatar | `Header` | Every dashboard page |
| Navigation (desktop and tablet) | A vertical list of the four links with the current one highlighted | `Sidebar` (renders the links through `NavItems`) | Every dashboard page, from 768px wide |
| Navigation (mobile) | The same links behind an "Open menu" / "Close menu" button | `MobileNav` | Every dashboard page, below 768px wide |
| Main content | Where the current page renders; the page's only `<main>` | `AppShell` | Every dashboard page |
| Metrics region | Summary number tiles and the holdings breakdown | `MetricCard`, `PortfolioSummary` | Home only |
| Activity region | A short list of recent events | `RecentActivity` | Home only |

`AppShell` is the frame that places Sidebar, Header and Main together. The metrics and activity regions live inside Main, on the Home page only.

In words, top to bottom on a phone: brand and menu button, then the page title, then the page content. On a laptop: a sidebar column on the left; to its right, the page title above the page content.

## 2. Component inventory

Props are written as name, plain-language type. "optional" means the parent may leave it out.

### Layout components (in `src/components/dashboard/`)

**AppShell**
- Responsibility: the outer frame. Arranges Sidebar, Header and the main region, and owns the single `<main id="main-content">`.
- Parent: the dashboard layout route, `src/routes/dashboard/route.tsx`.
- Children: Sidebar, Header, and the page content passed to it.
- Props: `children` (the page content to show in main).

**Header**
- Responsibility: shows the PREIshare name, the current page title (looked up from the nav list by URL) and the static demo-user label. Owns the only `<h1>`.
- Parent: AppShell.
- Children: none.
- Props: none. The title comes from `navConfig`, so there is one source for it.

**Sidebar**
- Responsibility: the persistent navigation column for tablet and desktop (768px up); hidden below that. Renders the brand and the links.
- Parent: AppShell.
- Children: NavItems.
- Props: `brandLabel` (text, optional; defaults to "PREIshare").

**MobileNav**
- Responsibility: phone-width navigation (below 768px). A toggle button whose text reads "Open menu" or "Close menu", with `aria-expanded` and `aria-controls`; the links are shown only while open. Owns the open/closed state and closes it when the route changes.
- Parent: AppShell.
- Children: NavItems (the same component Sidebar uses, so the links are identical).
- Props: `brandLabel` (text, optional; defaults to "PREIshare").

**NavItems**
- Responsibility: renders the four links from the nav list and marks the current one. A small helper for Sidebar, with no parent decisions of its own.
- Parent: Sidebar.
- Props: none.

**navConfig** (a data file, not a component)
- Responsibility: the one list of nav labels, paths and page titles. Sidebar and Header both read it, so a label and its page title cannot drift apart.
- Holds: label (text), path (one of the four dashboard URLs), title (text), exact (yes/no: highlight only on the exact URL; Home needs this).

### Home widgets (in `src/components/dashboard/`)

**MetricCard** (the reusable metric tile; first built under the name `StatsCard`)
- Responsibility: shows one headline number. Home uses three: total portfolio value, number of holdings, open deals. Renders its own "Mock data" label.
- Parent: the Home page.
- Props: `label` (text), `value` (text, already formatted, such as "$543,000"), `hint` (text, optional).

**PortfolioSummary**
- Responsibility: how holdings break down by property type. Shows no total value (a MetricCard does) and no individual holdings (the table does).
- Parent: the Home page.
- Props: `rows` (list of items, each with `id` (text), `label` (text) and `holdingCount` (number)); `emptyMessage` (text, optional).

**RecentActivity**
- Responsibility: a list of about five recent events. Renders its own "Mock data" label.
- Parent: the Home page.
- Props: `items` (list of items, each with `id` (text), `title` (text), `detail` (text), `date` (machine-readable date text) and `dateLabel` (readable date text)); `emptyMessage` (text, optional).

### Page-level components (in `src/components/dashboard/`)

| Component | Page | Responsibility | Props |
| --- | --- | --- | --- |
| `PortfolioTable` | Portfolio | A table of holdings, one per row | `rows` (list: `id`, `propertyName`, `propertyTypeLabel`, `valueLabel`, `shareLabel`, all text); `emptyMessage` (text, optional) |
| `DealsList` | Deals | Cards for the open deals it is given | `listings` (list of investor listings from `src/types/index.ts`); `emptyMessage` (text, optional) |
| `ProfileCard` | Profile | Read-only name, email, phone, investor-since date | `profile` (one item: `fullName`, `email`, `phone`, `investorSince`, `investorSinceLabel`, all text) |

### Rules every component follows

- **Pages own data; components only display it.** Props are already formatted text, and no value such as a dollar amount is written inside a component.
- Components never import mock data and never fetch anything.
- Every component that shows data renders its own visible "Mock data" label.
- Nav labels and paths exist only in `navConfig`.

## 3. Where the built design differs from the generic blueprint

| Generic blueprint item | As built | Why |
| --- | --- | --- |
| `MobileNav` as a separate component | **Built.** `Sidebar` is desktop and tablet only; `MobileNav` owns the phone menu and its open/closed state (local to MobileNav) | Each component has one job. Both read the same `NavItems`, so the links cannot drift apart. It was first built inside `Sidebar` and split out when this blueprint's named component was required. No drawer or overlay: the links expand in place |
| `MetricCard` | **Built as `MetricCard`** | It was first named `StatsCard` (the name in `component-plan.md`) and renamed to match this blueprint. Same job: one reusable tile |
| Header has a "user/placeholder label" | **Yes, now real:** the signed-in sponsor's email (from the layout route's session check) and a Sign out button. No menu or avatar | Sign-in exists, so the label shows the real user. Header never talks to Supabase; it reads the user from the layout route's context and calls the sign-out server function |
| Header takes `title` | **No props.** The title is read from `navConfig` | One source for the title, so it always equals the nav label |
| Sidebar takes `items` | **No such prop.** Items are read from `navConfig` | Only one list of nav items may exist |
| `PortfolioSummary` takes `headline`, `summaryLines`, `emptyMessage` | Takes `rows` only | A breakdown by property type; the page computes the rows. A free-text headline invites hard-coded copy and numbers inside the component |
| `RecentActivity` item field `timestamp` | `date` plus `dateLabel` | One value is machine-readable for the `<time>` element, the other is formatted for people |
| Components all in `src/components/dashboard/` | **Same.** Shell files and widgets share the folder | The dashboard `Header` does not collide with the starter `src/components/Header.tsx` |

## 4. Composition: the Home page (`/dashboard`)

Inside the shell's main region, in order:

1. A row of three `MetricCard`s: total portfolio value, number of holdings, open deals.
2. `PortfolioSummary`: the breakdown by property type.
3. `RecentActivity`: about five items.

The Home route file in `src/routes/dashboard/index.tsx` imports the placeholder data, works out the numbers (open deals come from the one shared "open deal" rule), and passes finished text and lists down. The components do none of that.

The other pages: Portfolio is one `PortfolioTable`; Deals is one `DealsList`; Profile is one `ProfileCard`.

**Empty states:** `PortfolioTable`, `DealsList`, `PortfolioSummary` and `RecentActivity` each accept an optional `emptyMessage`, shown instead of an empty list (each has a plain default). `MetricCard` always has a value.

## 5. Responsive behavior

Breakpoints are the width cutoffs where the layout changes. They are written out in `src/styles/dashboard.css` (CSS media queries cannot read shared variables), so changing one means changing every place it appears.

| Viewport | Width | Navigation | Page content |
| --- | --- | --- | --- |
| Mobile | below 768px | `MobileNav` stacks above the content. The links sit behind an "Open menu" / "Close menu" button (closes after you pick a page) | Single column. At 640px and up, stat cards go to 2 columns |
| Tablet | 768px to 1023px | The sidebar is a persistent 16rem column on the left. It does not collapse at this size; that choice is made | Stat cards in 2 columns |
| Desktop | 1024px and up | The same persistent 16rem sidebar | Stat cards in 3 columns |

Rules for anyone changing these:
- No sideways scrolling for the page itself. A wide table scrolls sideways **inside** its own labelled box instead.
- Menu button and nav links are at least 44px tall, so they are easy to tap.
- Nothing required on a phone may depend on hover.
- Keyboard focus is always visible on links and buttons in the shell.
- Content stays scrollable and the header does not crowd it out.

## 6. File paths

| Component | File |
| --- | --- |
| AppShell | `src/components/dashboard/AppShell.tsx` |
| Header | `src/components/dashboard/Header.tsx` |
| Sidebar | `src/components/dashboard/Sidebar.tsx` |
| MobileNav | `src/components/dashboard/MobileNav.tsx` |
| NavItems | `src/components/dashboard/NavItems.tsx` |
| navConfig | `src/components/dashboard/navConfig.ts` |
| MetricCard | `src/components/dashboard/MetricCard.tsx` |
| PortfolioSummary | `src/components/dashboard/PortfolioSummary.tsx` |
| RecentActivity | `src/components/dashboard/RecentActivity.tsx` |
| PortfolioTable | `src/components/dashboard/PortfolioTable.tsx` |
| DealsList | `src/components/dashboard/DealsList.tsx` |
| ProfileCard | `src/components/dashboard/ProfileCard.tsx` |
| Shell styles | `src/styles/dashboard.css` |

## 7. Out of scope (hard list)

- Authentication, sign-in, roles, and any user menu, avatar or sign-out control
- Live Supabase or PostgreSQL data, and any fetching or loaders inside components
- Any route beyond the four in the routing plan; no separate Activity page
- Chart libraries, maps, PDF export
- Editing holdings, editing the profile, or any action on a deal
- A drawer or overlay for the mobile menu (it expands in place)
- A design-system package, new UI-kit dependencies, or animation-heavy UI

## 8. Checks for this blueprint

- Every component above has one stated responsibility and one parent.
- No component's props contain a hard-coded investor value.
- Mobile, tablet and desktop navigation behavior is explicit and matches the breakpoints in `src/styles/dashboard.css`.
- Navigation labels and paths match the routing plan.
- The Home composition covers the brief's metrics and activity regions and nothing more.
- Names, props and paths in this file match the code; if a component is renamed or its props change, update this file, `component-plan.md` and the code in the same change.
