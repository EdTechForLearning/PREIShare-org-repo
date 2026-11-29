# PREIshare dashboard: responsive QA checklist

**Tester:** scripted run by Claude Code for Isaac B (not a human devtools session; see "How this was tested")
**Date:** 2026-11-29
**App URL tested:** http://localhost:3000/dashboard (dev server, `npm run dev`)
**Build / branch:** `main` at 304a168

## Breakpoints used

| Name    | Width  | How it was set                                  |
|---------|--------|-------------------------------------------------|
| Mobile  | 375px  | Headless Microsoft Edge, viewport 375 x 900     |
| Tablet  | 768px  | Headless Microsoft Edge, viewport 768 x 900     |
| Desktop | 1280px | Headless Microsoft Edge, viewport 1280 x 900    |

## How this was tested

A script (Playwright driving headless Edge) loaded `/dashboard` at each width and measured the page: horizontal scroll, element positions and sizes, overflow, visibility, tab order, and the mobile menu's open/close behavior. I also looked at full-page screenshots at 375px and 768px. **It is not a person using the browser's device toolbar.** It did not cover Safari, Firefox, a real phone or touch input, a screen reader, or a contrast audit. A human click-through at the three widths is still worth doing before handoff.

The only dashboard link at this point is Home, because the Portfolio, Deals and Profile pages were removed (see the note at the top of the README). Navigation checks therefore cover one link.

---

## Mobile (~375px)

| ID | Check | Status (Pass/Fail) | Symptom / notes | Fix notes (prompt + files) |
|----|--------|--------------------|-----------------|----------------------------|
| M1 | No horizontal page scroll | Pass | Page width equals window width (overflow 0px), also with the menu open | none |
| M2 | Header remains visible and usable | Pass | Header is visible, full 375px wide, no overflow. It shows the PREIshare name, the page title "Home" and the demo-user label, which wraps under the title | none |
| M3 | Desktop sidebar is hidden or off-canvas (not permanently covering content) | Pass | `.dashboard-sidebar` is not displayed below 768px | none |
| M4 | MobileNav or menu control is visible | Pass | "Open menu" button, 102 x 44px, in a bar above the header | none |
| M5 | Menu opens and closes navigation links | Pass | Click: label becomes "Close menu", `aria-expanded` true, the Home link appears. Click again: back to "Open menu", link gone from the page | none |
| M6 | Main content readable without pinched text | Pass | Body text 14px, content padding 16px, content width 343px | none |
| M7 | Metric cards stack in a single column | Pass | Three cards, each 343px wide, one per row | none |
| M8 | PortfolioSummary does not overflow or clip | Pass | 343px wide, no overflow. The mock-data label and the row counts are fully visible | none |
| M9 | RecentActivity list wraps; no cut-off timestamps/labels | Pass | All 5 dates visible, none cut off or past the viewport edge | none |
| M10 | Empty-state messaging (if shown) is fully visible | Not tested | The home page passes non-empty mock data, so no empty message is on screen. The widgets' empty copy has not been seen rendered | n/a |

## Tablet (~768px)

| ID | Check | Status (Pass/Fail) | Symptom / notes | Fix notes (prompt + files) |
|----|--------|--------------------|-----------------|----------------------------|
| T1 | No horizontal page scroll | Pass | Overflow 0px | none |
| T2 | Navigation pattern matches plan (sidebar, rail, or menu, not both fighting) | Pass | At 768px exactly the persistent 16rem sidebar shows and the mobile menu is hidden. Below 768px (checked at 767 in the earlier pass) it flips to the mobile menu | none |
| T3 | Header + content spacing not cramped | Pass | Content padding 24px. Header 97px tall, name and title on the left, demo label on the right, no wrapping | none |
| T4 | Metric cards use a sensible 2-column (or planned) layout | Pass (note) | 2 columns of 224px, then the third card alone in the second row. That is the planned 2-column layout; the lone third card leaves empty space beside it | none |
| T5 | PortfolioSummary and RecentActivity share space without overlap | Pass | They stack at this width (side by side starts at 1024px), full width each, no overlap | none |
| T6 | Touch targets / click targets large enough to use | Pass | Nav link 44px tall. The mobile toggle is 44px tall but not shown at this width | none |

## Desktop (~1280px)

| ID | Check | Status (Pass/Fail) | Symptom / notes | Fix notes (prompt + files) |
|----|--------|--------------------|-----------------|----------------------------|
| D1 | Sidebar visible and usable per architecture | Pass | 256px column on the left. The Home link is 44px tall and highlighted as the current page | none |
| D2 | MobileNav hidden or not duplicating full sidebar awkwardly | Pass | `.mobile-nav` and its button are not displayed | none |
| D3 | Main region has comfortable padding/margins | Pass | 24px padding, main column 1024px wide | none |
| D4 | Metric cards align in a multi-column row as planned | Pass | Three cards in one row, each 315px wide | none |
| D5 | PortfolioSummary + RecentActivity sit in intended regions | Pass | Side by side, 480px each, same height, no overlap | none |
| D6 | Long labels/numbers do not break the header or sidebar width | Pass | Header has no overflow and the sidebar stays 256px. Only short labels exist today; a long investor name or a long page title has not been tried | none |

## Cross-cutting issues

| ID | Check | Status | Notes |
|----|--------|--------|-------|
| X1 | Focus order / keyboard: menu and links reachable | Pass | At 375px, Tab reaches the "Open menu" button; with the menu closed there are no links to tab into. After opening, Tab lands on the Home link. At 768 and 1280px the first Tab stop is the Home link. In the dev server the TanStack devtools button also takes a Tab stop |
| X2 | No layout jump when opening/closing mobile menu | Pass (note) | The menu expands in place, with no overlay. Opening it pushes the page content down by 44px (one link). There is no sideways movement. With more links it would push down further |
| X3 | Stacking order: important metrics appear before low-priority lists on small screens | Pass | At 375px the order top to bottom is: three metric cards, holdings breakdown, recent activity |

## Targeted fix log (one row per prompt cycle)

| Cycle | Breakpoint | File(s) touched | Prompt summary (one sentence) | Result after re-test |
|-------|------------|-----------------|-------------------------------|----------------------|
| none | n/a | none | No checklist row failed, so no fix prompt was needed and no component or route file was changed in this step | n/a |

## Known limitations

Things seen but not fixed, with reasons:

- **Duplicate "PREIshare" text.** The brand shows in the navigation (sidebar or mobile bar) and again as a small label above the page title in the header, at every width. It is redundant but harmless; removing one is a design choice.
- **Dev-only devtools button.** The TanStack devtools icon floats at the bottom right in the dev server and overlaps some content in the screenshots (for example, the end of a row in the holdings breakdown at 375px). I believe it does not exist in the production build, but I did not re-check that in this pass.
- **Lone third card at tablet width.** The 2-column layout leaves the third metric card alone in a row. Acceptable; a different breakpoint or a 3-column layout from 768px would change this.
- **Empty states not seen rendered** (M10), because the page always has mock data.
- **Only one nav link.** Menu behavior with several links, including closing the menu after navigating, was not re-tested here because the other pages no longer exist.
- **Dev-only console error.** The router-devtools message (D2 in `docs/verification-checklist.md`) still appears on page load in the dev server.

## Sign-off

- [x] Critical mobile checks M1 to M7 pass
- [x] Critical tablet checks T1 to T5 pass
- [x] Critical desktop checks D1 to D5 pass
- [x] Fix log filled for every change made during QA (none were needed)
- [x] Touched components still match the architecture (nothing was touched)

**Ready for stakeholder handoff draft:** Yes, with the caveat that this was a scripted pass. A quick human check in the browser's device toolbar at 375, 768 and 1280px is recommended before presenting.
