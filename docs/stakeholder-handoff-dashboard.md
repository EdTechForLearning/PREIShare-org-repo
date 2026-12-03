# PREIshare Investor Dashboard: Stakeholder Handoff

**Sprint focus:** Responsive investor dashboard shell (TanStack Start routes and React UI)
**Audience:** PREIshare product stakeholders and the owners of the next implementation topic
**Date:** 2026-11-29
**Prepared by:** Isaac B (drafted with Claude Code from the repo's documents and route files)
**Repo state described:** `main` at 6407532

**In one line:** the dashboard home works as a responsive shell with clearly labeled placeholder data. Sponsors can sign up, sign in and sign out, and `/dashboard` is protected; the data on it is still placeholder, and signed-in sponsors can add and view their own property listings, which are real data in Postgres. Of the original four investor pages only Home exists on `main` (the other three are preserved at a git tag; see section 4).

## 1. Demo today

Live entry points: `src/routes/dashboard/route.tsx` (layout) and `src/routes/dashboard/index.tsx` (home). Run it with `npm install` then `npm run dev`, and open http://localhost:3000/dashboard.

- Open `/dashboard`. The page title reads "Home".
- **Header:** PREIshare name, the page title, the signed-in sponsor's email and a Sign out button. Signed-out visitors to `/dashboard` are sent to `/auth/login`.
- **Desktop and tablet (768px and up):** a persistent navigation column on the left with one link, Home, highlighted as the current page.
- **Phone (below 768px):** the navigation column is replaced by a bar with an "Open menu" / "Close menu" button; the links appear when it is open.
- **Home content, all placeholder data, each labeled "Mock data":**
  - Three metric cards: total portfolio value ($543,000), number of holdings (4), open deals (2).
  - A breakdown of holdings by property type.
  - A list of five recent activity items.
- The starter pages `/` and `/about` still exist, with their own header and footer.

**Not part of this demo:** live data, sign-in, editing anything, or production hardening. Every figure above is invented.

## 2. Requirements traceability

Criteria are quoted from section 6 of [preishare-dashboard-requirements.md](preishare-dashboard-requirements.md). Status is as of the repo state above. "Evidence" names a file, component, or the QA record.

| Success criterion (verbatim) | Status | Evidence |
| --- | --- | --- |
| Open `/dashboard` in the browser and it loads. The page title reads "Home". | **Met** | `src/routes/dashboard/index.tsx` served through the layout in `route.tsx`. `/dashboard` returned HTTP 200 with one `<h1>` reading "Home". Page title comes from `src/components/dashboard/navConfig.ts` |
| On a desktop width (1280px), the header, a persistent sidebar, the metrics cards and the recent-activity list are all visible on Home. | **Met** | `docs/responsive-qa-checklist.md` rows D1 to D5 (scripted check at 1280px). Components: `Header`, `Sidebar`, `MetricCard`, `PortfolioSummary`, `RecentActivity` |
| From any of the four pages, click once in the navigation to reach each of the other three; the page title changes to match the nav label and the current nav item is highlighted. | **Not yet** | Only Home exists on `main`, so there is nothing to navigate to. The Portfolio, Deals and Profile pages were removed to reduce the route tree to the layout and home. The earlier four-page version passed this check and is preserved at git tag `sprint3-shell` (`docs/verification-checklist.md` N1 to N4 was recorded against it). On `main` the current page is highlighted (QA row D1) |
| At phone width (375px), the navigation collapses behind a Menu control, opens, and closes after you choose a page. Nothing overlaps and the page does not scroll sideways. | **Partial** | `MobileNav` collapses, opens and closes with the button, and there is no sideways scroll (QA rows M1, M3 to M5). "Closes after you choose a page" has not been re-tested on `main`, because Home is the only link |
| Every number, table and list on every dashboard page shows a visible "Mock data" label. | **Met** | `MetricCard`, `PortfolioSummary` and `RecentActivity` each render the label themselves. Home shows 5 of them (3 cards, breakdown, activity) |
| No sign-in, payment, invest, edit or checkout control appears anywhere. | **Met** | No such control in the routes or components. The only buttons are the mobile menu toggle |
| No page exists beyond the four in section 3 (the starter app's `/` and `/about` pages are the only others). | **Met** | The route tree has `/`, `/about`, `/dashboard` only (`src/routeTree.gen.ts`). It is fewer than four dashboard pages, not more |
| `npm run typecheck` and `npm run build` still pass. | **Met** | Both exit 0 at the repo state above. `npm run typecheck:errors` is meant to fail and reports exactly 9 intentional errors |
| A teammate can read this brief and understand the scope in under five minutes. | **Partial** | The brief is about two pages of plain language, but nobody has been timed reading it |

## 3. Decisions made

So the next topic does not re-argue them. Sources: [dashboard-routing-plan.md](dashboard-routing-plan.md) and [dashboard-component-architecture.md](dashboard-component-architecture.md).

- **Routing:** TanStack Start file-based routes. `src/routes/dashboard/route.tsx` is the layout for `/dashboard` and `src/routes/dashboard/index.tsx` is the home. The route tree is generated; there is no separate route config.
- **Starter pages:** `/` and `/about` sit under a pathless `_site` layout, so the dashboard shows exactly one header and one navigation.
- **One shell, one set of landmarks:** `AppShell` owns the single `<main>`. `Header` owns the page's only `<h1>`. Pages do not render their own.
- **One list of navigation items:** `navConfig.ts` holds the labels, paths and titles. `Sidebar` and `MobileNav` both render it through `NavItems`, so they cannot differ.
- **Separate desktop and phone navigation:** `Sidebar` (768px and up) and `MobileNav` (below 768px) are separate components.
- **Pages own data, widgets only display it:** the route file imports the placeholder data and passes finished values as props. `MetricCard`, `PortfolioSummary` and `RecentActivity` do not fetch or import data, so switching to live data means changing the route file.
- **Placeholder data is always labeled:** every widget shows "Mock data", and each can show an `emptyMessage` when its list is empty.
- **Breakpoints:** 768px (sidebar versus phone menu), 640px and 1024px (cards go 1, 2, then 3 columns). They are written in `src/styles/dashboard.css`.

## 4. Known limitations

- **Mock data only.** Metrics, breakdown and activity come from `src/fixtures/`, not a database. Nothing here is connected to Supabase or PostgreSQL.
- **Authentication is new and only lightly checked.** Sign-up, sign-in and sign-out work against Supabase Auth, and the dashboard checks the session on the server. The dashboard content itself is still the same mock data for every signed-in sponsor, and the new sponsor listings pages (`/dashboard/listings`, `/dashboard/listings/new`) are real, per-sponsor data. Listings cannot yet be edited or deleted from the screen, and the two-account separation was tested through the server functions and the pages. `src/lib/user.ts` is an unused stub.
- **Read-only.** No forms or actions that save anything.
- **Only the Home page is on `main`.** Portfolio, Deals and Profile were removed to meet a route-tree requirement. The full four-page shell, with its verification and handoff documents, is preserved at git tag `sprint3-shell` (bb43cdb). Several documents still describe four pages: `docs/dashboard-routing-plan.md`, `docs/component-plan.md`, `docs/dashboard-ia.md`, `docs/preishare-dashboard-requirements.md` section 3, `docs/verification-checklist.md` and `docs/sprint3-handoff.md`. Treat them as describing the tagged version, and bring them in line with whichever version is chosen.
- **Unused components remain.** `PortfolioTable`, `DealsList` and `ProfileCard` are built and typechecked but no route uses them.
- **QA residual risks** (from `docs/responsive-qa-checklist.md`):
  - The responsive pass was scripted in headless Edge, not done by a person in the browser. It did not cover Safari, Firefox, a real phone, a screen reader or a contrast audit.
  - Empty-state copy has not been seen rendered, because Home always has data.
  - The mobile menu was tested with one link only.
  - "PREIshare" appears twice at every width (navigation and above the page title).
  - At tablet width the third metric card sits alone in its row.
  - The TanStack devtools icon overlaps content in the dev server; I believe it is absent from production but did not confirm.
  - The dev server logs a router-devtools console error on load (`docs/verification-checklist.md` D2).
- **Repository housekeeping:** `@tanstack/*` dependencies in `package.json` are set to `"latest"`; there is no CI, test script or lint script; `app.config.ts` and a `pnpm` block in `package.json` are leftovers.

## 5. Recommended next sprint work

1. **Decide the page set.** Either restore Portfolio, Deals and Profile from the `sprint3-shell` tag or keep Home only, then update the documents listed in section 4 to match. This also re-opens the "one click between pages" criterion.
2. **Add CI and housekeeping:** pin the `"latest"` dependencies, remove the dead config, and run `typecheck`, `typecheck:errors` (assert exactly 9) and `build` on pull requests.
3. **Add a holdings type and validate data where it enters the app,** before any live data is connected.
4. **Add authentication and protect `/dashboard`** for signed-in investors. The guard belongs in the layout route (`route.tsx`); replace the static demo label with the real investor.
5. **Connect loaders and server functions to Supabase** for portfolio and activity reads, one page at a time. Remove "Mock data" labels as each page goes live.
6. **Re-run the responsive checklist** with real content lengths (long names, empty and full lists), and have a person do a pass in a real browser and on a phone.

## 6. Artifact index

- Requirements: `docs/preishare-dashboard-requirements.md`
- Routing plan: `docs/dashboard-routing-plan.md`
- Component architecture: `docs/dashboard-component-architecture.md`
- Responsive QA: `docs/responsive-qa-checklist.md`
- Earlier full-shell handoff, verification and decisions (describe the tagged four-page version): `docs/sprint3-handoff.md`, `docs/verification-checklist.md`, `docs/architecture-decisions.md`
- Routes: `src/routes/dashboard/route.tsx`, `src/routes/dashboard/index.tsx`
- Components: `src/components/dashboard/` (shell: `AppShell`, `Header`, `Sidebar`, `MobileNav`, `NavItems`, `navConfig.ts`; widgets: `MetricCard`, `PortfolioSummary`, `RecentActivity`, plus the unused `PortfolioTable`, `DealsList`, `ProfileCard`)
- Full four-page shell: git tag `sprint3-shell`
