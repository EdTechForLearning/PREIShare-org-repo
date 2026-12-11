# Saved Properties handoff (Sprint 7, topic 1)

Who this is for: the sponsor (plain language) and topic 2 (the person who will open the pull request).

Written 2026-12-10, from the four notes listed at the bottom. Nothing here says the feature is live.

Update 2026-12-10, after the merge: the feature was merged in PR #2 (merge commit b2133b0) and is now on Production. See `docs/saved-properties/merge-record.md` and `docs/saved-properties/production-deploy-check.md`. The text below describes the state before the merge.

## Sponsor story

A signed-in investor can keep a private shortlist of properties they chose to save. They can save a property from a listing card or a search result, remove it again, open a Saved page that shows only their own list, and see a short "More like this" list of similar properties under each saved one. Other investors must not see or change that list. Hiding a button in the browser is not what protects it. The database itself refuses.

## What is on the branch (not on Production yet)

- Feature branch name: `feature/saved-properties`
- This note does not mean the public site already has Save, the Saved page, or More Like This. On 2026-12-10 the Production address answered normally on its home page, and the Saved page returned "not found", which is what an unmerged feature looks like (see `docs/saved-properties/production-readiness.md`).
- More Like This reuses the existing similarity search helper. No second embedding column was added.
- The listings table, pgvector and the `match_properties` function were not recreated.
- The branch is ahead of `main`, and `main` has nothing the branch is missing, so the pull request has no conflicts to resolve as of 2026-12-10.

## Privacy decision

In everyday words: the database itself refuses to show or change another investor's saved rows, even if someone bypasses the website and asks it directly.

Technical name: Row Level Security on the `saved_properties` table limits each investor to rows whose `user_id` is their own signed-in id. The server code also takes the investor from the sign-in session and never from the request, so a request cannot name a different owner. Details and the two-account test results are in `docs/saved-properties/data-model.md`.

## Files this topic added or changed

New files:

- `supabase/migrations/20260415000000_saved_properties.sql`
- `docs/saved-properties/feature-brief.md`
- `docs/saved-properties/data-model.md`
- `docs/saved-properties/verification-checklist.md`
- `docs/saved-properties/production-readiness.md`
- `src/types/saved-property.ts`
- `src/server/saved-properties.ts`
- `src/server/saved-properties.test.ts`
- `src/components/listings/SavePropertyButton.tsx`
- `src/components/saved/MoreLikeThis.tsx`
- `src/components/search/SearchResults.tsx` (the results list moved out of the search page, with the Save button added)
- `src/routes/saved.tsx`

Existing files edited:

- `src/types/index.ts` (one export line)
- `src/lib/supabase/types.ts` (the saved table added to the typed database description)
- `src/components/listings/ListingCard.tsx` (Save button and an `id` field)
- `src/routes/search.tsx` (now uses `SearchResults`)
- `src/routeTree.gen.ts` (generated, gains the `/saved` route)
- `src/components/layout/navConfig.ts` (moved here from `src/components/dashboard/`, and gains a Saved link)
- `src/components/dashboard/Header.tsx` and `src/components/dashboard/NavItems.tsx` (import path only)
- Six older docs that named the old nav config path: `docs/architecture-decisions.md`, `docs/dashboard-component-architecture.md`, `docs/dashboard-routing-plan.md`, `docs/semantic-search-handoff.md`, `docs/sprint3-handoff.md`, `docs/stakeholder-handoff-dashboard.md` (one line each)

`.github/workflows/pr-ci.yml` already existed and was left unchanged.

## What topic 2 must do (in this order)

1. Open a pull request from `feature/saved-properties` into `main` of the repository the Hobby project deploys from (`docs/vercel-hobby-setup.md`). Do not merge from this note.
2. Wait until the existing check in `.github/workflows/pr-ci.yml` (the job named `quality`) is green. Do not add a second workflow. Do not use the owner bypass on the branch rule to skip the check or the approval.
3. Human review using `docs/ci/human-judgment-checklist.md`, `docs/ci/ai-pr-review-prompts.md` and `docs/ci/branch-protection-checklist.md`. An AI review comment is advice only. A person approves.
4. Merge only after the green check and the human review.
5. On the same Production address (the one Vercel Hobby project; see `docs/vercel-hobby-setup.md` and `docs/saved-properties/production-readiness.md`), check Save, Remove, the Saved page and More Like This. Do not create a new hosting project. A 404 on the home page after the merge means the deploy failed, even if the build was green.

## Open risks a sponsor can read

- Until topic 2 merges, the public site will not show this feature.
- Two investors must never see each other's saved properties. The database rule is what enforces that, not a hidden button. It was tested once with two test accounts on 2026-12-10 (one investor saw their own saved row and the other saw none). Anyone who changes the rule or the table later should repeat that test.
- The new database change was applied on 2026-12-10 to the existing Supabase project the app already uses, but that project's name was not written down. If it is not the same database the live site uses, Save will fail after the website updates. Topic 2 should confirm this with whoever manages Supabase. Keys stay in the host dashboard, not in git.
- The Save button on listing cards and search results always starts as "Save", even for a property already saved. Clicking it still works. On the Saved page, a removed property disappears straight away, because the page reloads its list after a remove (confirmed in a browser with one account on 2026-12-10).
- "More like this" sends each saved property's text to the embedding service once per page load. A long shortlist means many calls, which can cost money.
- None of the screens were clicked through in a browser with a signed-in account during this topic. The checks done were type checks, lint, unit tests for the ownership helper, and a database test. The browser walk-through is part of topic 2.
- The practice pull request with a planted privacy mistake (the earlier CI sample) is still open and must not be merged.

## Notes this handoff is based on

- `docs/saved-properties/feature-brief.md`
- `docs/saved-properties/data-model.md`
- `docs/saved-properties/verification-checklist.md`
- `docs/saved-properties/production-readiness.md`

## What we did not do

No new app, no new listings table, no second embedding column, no second CI workflow, no new Vercel project, no secrets in this file.
