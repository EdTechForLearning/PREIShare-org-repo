# PREIshare Dashboard Routing Plan

**Date:** 2026-11-29
**Audience:** anyone adding or reviewing dashboard routes, including people new to TanStack Start.

## Purpose

Map each investor-facing dashboard URL to a TanStack Start route file, and tie each URL to a requirement in [preishare-dashboard-requirements.md](preishare-dashboard-requirements.md) (called "the brief" below).

**Status: this tree is already built.** The Sprint 3 shell created every file named here, so this document records and justifies the tree rather than proposing new files. No route files were created or changed to write it. Where the plan differs from a generic starter plan, the difference is called out in "Decisions".

How file-based routing works here, in three lines:
- A file under `src/routes/` becomes a URL. `src/routes/dashboard/deals.tsx` is `/dashboard/deals`.
- A **layout route** wraps child pages. `src/routes/dashboard.tsx` renders the shell around an `<Outlet />`; the child page appears where the outlet is.
- An **index route** is the default page of a folder. `src/routes/dashboard/index.tsx` is `/dashboard` itself.

`src/routeTree.gen.ts` is generated from these files by `npm run generate-routes` (or the dev server). Never edit it by hand.

## 1. Inventory: route files found

| File | URL it maps to | Role | Notes |
| --- | --- | --- | --- |
| `src/routes/__root.tsx` | (every page) | Root document | Renders the html, head, body, scripts and devtools only. No header or footer. Do not add chrome here |
| `src/routes/_site.tsx` | (none; pathless) | Layout for the starter pages | The `_` prefix groups routes without adding to the URL. Renders the starter `Header` and `Footer` around an outlet |
| `src/routes/_site/index.tsx` | `/` | Starter home page | Existing starter page, kept |
| `src/routes/_site/about.tsx` | `/about` | Starter about page | Existing starter page, kept |
| `src/routes/dashboard.tsx` | `/dashboard` (prefix) | **Dashboard layout route** | Renders `AppShell` around an outlet, so all `/dashboard/*` pages share one frame |
| `src/routes/dashboard/index.tsx` | `/dashboard` | Index page: Home | Metrics and recent activity |
| `src/routes/dashboard/portfolio.tsx` | `/dashboard/portfolio` | Child page | Table of placeholder holdings |
| `src/routes/dashboard/deals.tsx` | `/dashboard/deals` | Child page | Open deals from the sample listings |
| `src/routes/dashboard/profile.tsx` | `/dashboard/profile` | Child page | Read-only placeholder profile |
| `src/routeTree.gen.ts` | (generated) | Route tree | Generated and committed. Config: `tsr.config.json` (`"target": "react"`) |

The generated tree lists seven full paths: `/`, `/about`, `/dashboard`, `/dashboard/` (the index form of the same page), `/dashboard/portfolio`, `/dashboard/deals`, `/dashboard/profile`. There are no API routes, no auth routes and no other pages.

## 2. Planned dashboard route tree

```text
__root.tsx                       document only (html, head, body)
├── _site.tsx                    pathless layout: starter header + footer
│   ├── _site/index.tsx          /
│   └── _site/about.tsx          /about
└── dashboard.tsx                /dashboard layout: AppShell (header + sidebar + main) + Outlet
    ├── dashboard/index.tsx      /dashboard            Home (index)
    ├── dashboard/portfolio.tsx  /dashboard/portfolio  Portfolio
    ├── dashboard/deals.tsx      /dashboard/deals      Deals
    └── dashboard/profile.tsx    /dashboard/profile    Profile
```

Four dashboard pages, one layout. The nav labels and paths are listed only in `src/components/dashboard/navConfig.ts`, so adding a page means a route file plus one entry there.

## 3. File map and requirement trace

Brief section numbers are the headings in [preishare-dashboard-requirements.md](preishare-dashboard-requirements.md).

| URL | File | What it renders | Requirement it satisfies |
| --- | --- | --- | --- |
| `/dashboard` (layout) | `src/routes/dashboard.tsx` | The shared frame, with the child page in the outlet | Brief §4 regions 1 and 2 (header and navigation) and the main content area; §5 must-have: "one app shell that composes header, navigation and main content for every dashboard page"; §6: one click between pages |
| `/dashboard` (index) | `src/routes/dashboard/index.tsx` | Three metric cards, the holdings breakdown, about five recent activity items | §2 goals 3 and 4 (metrics at a glance, scan recent activity); §4 regions 3 and 4 (metrics and activity); §5: placeholder metric cards and activity list on the home page; §6: opens at `/dashboard`, title "Home" |
| `/dashboard/portfolio` | `src/routes/dashboard/portfolio.tsx` | Table: property name, type, value, ownership share | §3 screens table (Portfolio); §2 goal 2 (move around the sections) |
| `/dashboard/deals` | `src/routes/dashboard/deals.tsx` | Open deals only (published or under offer) | §3 screens table (Deals) |
| `/dashboard/profile` | `src/routes/dashboard/profile.tsx` | Name, email, phone, investor-since date | §3 screens table (Profile) |
| `/` and `/about` | `src/routes/_site/index.tsx`, `_site/about.tsx` | Starter pages | Not a dashboard requirement. Kept so nothing existing was deleted |

Every page also carries the "Mock data" label (§5, §6) and the single-page-title rule (the title equals the nav label).

## 4. Layout vs page responsibilities

- **Layout (`dashboard.tsx`):** renders the shell only: header, navigation, the main region and an outlet. It holds no metrics, tables or business content, and no mock data.
- **Index (`dashboard/index.tsx`):** composes the home widgets. It sits inside the layout, so it never renders its own header or navigation.
- **Child pages:** each renders only its own content. They do not render `<main>` or a page `<h1>`; the shell owns those.
- **Pages own data.** Route files import the mock data and pass it down; components only display it. (Detail is in [component-plan.md](component-plan.md) and ADR-005 in [architecture-decisions.md](architecture-decisions.md).)

## 5. Navigation labels

| Label | Path | Requirement link |
| --- | --- | --- |
| Home | `/dashboard` | §2 goals 1, 3, 4: the investor's first screen with metrics and activity |
| Portfolio | `/dashboard/portfolio` | §3 Portfolio screen |
| Deals | `/dashboard/deals` | §3 Deals screen |
| Profile | `/dashboard/profile` | §3 Profile screen |

## 6. Decisions: where this differs from a generic dashboard plan

| Question | Decision | Why |
| --- | --- | --- |
| Layout file: `dashboard/route.tsx` or `dashboard.tsx`? | **`src/routes/dashboard.tsx`**, with the child pages in the `dashboard/` folder | Both forms work in TanStack Router and register the same `/dashboard` layout. It started flat, was moved to `dashboard/route.tsx` for the route-tree step, and was moved back to `dashboard.tsx` (2026-12-02) because the sponsor login step names that path. Never have both files: that would define the layout twice |
| Is there a `/dashboard/activity` page? | **No.** Recent activity is a region on Home | The brief puts the activity region on the home page and says the dashboard has exactly four pages (§3). An Activity page would be a fifth page, so it is Later if it is ever wanted |
| Is the Overview label "Overview" or "Home"? | **Home** | The brief and the nav config use "Home". Page title and nav label are the same word |
| Do the starter pages share the dashboard shell? | **No.** They sit under the pathless `_site` layout | Dashboard pages must show exactly one header and one navigation. The root renders no chrome, so each section brings its own |
| Do child pages need an "index" folder form? | **No.** Single files, no `portfolio/index.tsx` | Nothing nests under these pages yet. If one does (for example `/dashboard/deals/$dealId`), convert that page to a folder at that time |
| Auth guard on the layout? | **Yes (added in Sprint 4).** `beforeLoad` in `dashboard.tsx` verifies the signed-in user on the server and redirects everyone else to `/login` | One guard on the layout covers every child path. The earlier sprint left pages public because sign-in did not exist yet |

## 7. Out of scope for this plan

- Component props, styling, and the responsive behavior (see [component-plan.md](component-plan.md) and ADR-006)
- Auth guards, loaders and the shape of live data
- API routes and Supabase queries
- Any URL not in the tree above (see the brief's §8 scope-creep watch list)

## 8. Checks for implementation steps

Each is observable:

- Visiting `/dashboard` shows the shell and the Home content, with the title "Home".
- `/dashboard/portfolio`, `/dashboard/deals` and `/dashboard/profile` render **inside** the same shell: the sidebar and header stay while only the main content changes, and the page is not reloaded.
- `/` and `/about` still work and still show the starter header and footer; no dashboard page shows them.
- The route list matches section 1: after any routing change, `src/routeTree.gen.ts` lists no paths beyond those in section 1 unless this plan was updated first.
- `npm run typecheck` and `npm run build` pass.

## 9. Open questions

- **Unknown URLs.** `/dashboard/nope` shows the framework's default Not Found inside the shell, and `/nope` shows it with no header or footer (the root renders no chrome). A designed Not Found is a follow-up; no route is needed for it.
- **Deal detail pages.** A page per deal (`/dashboard/deals/$dealId`) is not in the brief. Decide in a later sprint, and add it here before building.
- **A separate Activity page.** Only if a stakeholder asks. It would need the brief's §3 updated first.
