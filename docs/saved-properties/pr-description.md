# Pull request proposal: Saved Properties shortlist

## Proposal identity

- Source branch: feature/saved-properties.
- Target branch: main.
- Status: Not opened yet. Not merged. Not verified on the Production URL.
- This proposal extends the existing PREIshare application.
- This document is a proposal to merge the branch `feature/saved-properties` into `main` and is not a second copy of the PREIshare app.
- It does not create a new application, repository, or hosting project.
- It does not replace or modify docs/onboarding/pr-description.md.
- Merging must wait for green CI checks and human review.

## User-visible change

A signed-in investor can maintain a private property shortlist:

- The investor can open the **Saved** navigation item and reach `/saved`, which is protected by the existing sign-in redirect in `src/routes/saved.tsx` and linked by `src/components/layout/navConfig.ts`.
- Existing listing cards use the shared `SavePropertyButton` component. It shows **Save**, can enter **Saving…**, then shows **Saved — Remove** after a successful save. The control calls the server save/remove functions from `src/components/listings/SavePropertyButton.tsx` and is rendered by `src/components/listings/ListingCard.tsx`.
- The signed-in investor can open `/saved` to view the heading **Saved properties** and the saved shortlist. The route lists saved properties and provides the existing **Search properties** empty state in `src/routes/saved.tsx`.
- A saved property can display **More like this** recommendations using the existing similarity lookup implemented by `src/components/saved/MoreLikeThis.tsx`, using the existing search function in `src/lib/property-search.ts`.

The feature does not claim a search-results integration: `src/components/search/SearchResults.tsx` does not exist, and the existing search route in `src/routes/search.tsx` has no confirmed shared Save/Remove control integration.

No new listings table was created. No second embedding column or second similarity function was created. No second CI workflow or new Vercel project was created. The existing application, existing CI workflow, and existing Vercel Hobby project are reused.

## Privacy risk

One investor must not be able to view or change another investor's saved properties. The application is intended to obtain the user identity from the authenticated session, filter saved rows by that identity, and prevent browser-supplied identity from being trusted. The server functions in `src/server/saved-properties.ts` verify the session and apply owner checks to list, save, and remove operations.

The migration `supabase/migrations/20260415000000_saved_properties.sql` adds row-level security and select, insert, update, and delete policies that require `user_id = auth.uid()`. This is evidence of the intended ownership protection, but the migration is not recorded as successfully applied to the Production database, and no database-level RLS isolation result is independently proven.

The local second-investor rehearsal also observed that Investor A's saved property was absent while Investor B had a separate signed-in session. That browser check does not by itself prove every RLS policy or live database behavior.

## How to demo

Follow this order:

1. **Sign in as Investor A.** While signed out, open `/saved`. The route redirects to `/login`, where the page heading is **Sponsor login**, fields are **Email** and **Password**, and the action is **Sign in**. Sign in with the prepared Investor A account.
2. **Find an existing property.** Use the existing listings interface and choose a property card.
3. **Save the property.** On Investor A's property card, click **Save** once and wait for the action to finish. A successful state should show **Saved — Remove**. If a failure occurs, do not report it as saved.
4. **Open Saved.** Click **Saved** in the existing navigation and confirm `/saved`. The heading should be **Saved properties**, with the saved property in Investor A's shortlist.
5. **Demonstrate More Like This.** On the saved property, wait for **Looking for similar listings…** to finish. The result may show **More like this**, **No similar listings yet.**, or **Similar listings could not be loaded. Try again later.** Do not report a recommendation that was not visible.
6. **Sign in separately as Investor B.** End or separate Investor A's session, sign in as Investor B, and open `/saved`. Investor A's saved property must not appear.
7. **Return to Investor A and remove the property.** Sign back in as Investor A and return to the property card. Use **Saved — Remove** only if that exact state is visible and wait for the action to finish. The successful state should return to **Save**.
8. **Show the empty list.** Open or refresh `/saved` as Investor A. If no properties remain, show **You have not saved any properties yet.** and the **Search properties** action.

The recorded rehearsal in `docs/saved-properties/demo-rehearsal.md` is **pass**. It observed the local `/saved` sign-in redirect, a successful Investor A sign-in, successful Save and Remove actions, the **Saved properties** page, a completed More Like This check, and the absence of Investor A's property while Investor B was signed in. The rehearsal was local at `http://localhost:3000`; it was not a Production or Preview verification. The specific More Like This recommendation outcome was not recorded, and the rehearsal does not independently prove database RLS.

## Checks that must be green before merge

The required CI job name is **quality**, as directed by the instructor. The workflow `.github/workflows/pr-ci.yml` currently defines workflow name **PR CI** and job **ci** instead, so this is a discrepancy that remains to be reconciled; the workflow is not modified here. The required checks are:

| Required check | Actual workflow step |
|---|---|
| install | `npm ci` (no explicit step name) |
| typecheck | **Typecheck**: `npm run typecheck` |
| build | **Build**: `npm run build` |
| lint | **Lint**: `npm run lint` |
| test | **Test**: `npm run test` |

Green CI means these automated checks passed. It does not mean human approval or Production verification has occurred.

## Limits

- AI review may provide advisory findings only.
- AI must not approve, merge, or declare PREIshare safe.
- The review rules are defined in `docs/ci/ai-pr-review-prompts.md`.
- This proposal contains no EXAMPLE_ONLY findings.
- It contains no secrets, passwords, API keys, or connection strings.
- The saved-properties migration's application to the Production database is not confirmed.
- The feature brief references `public.property_listings`, while the documented live schema identifies `public.properties` as the existing foreign-key target; this discrepancy remains unresolved.
- Live Save, Remove, More Like This, and two-investor RLS isolation require verification. The local browser rehearsal does not prove migration application or database behavior.
- The ownership unit tests in `src/server/saved-properties.test.ts` exercise an ownership helper; they do not independently prove migration application, database writes, RLS, or browser behavior.

## Claim check

| Claim | Evidence file already on this branch | Matches? |
|---|---|---|
| Investor can open the signed-in `/saved` page. | `src/routes/saved.tsx`; `src/components/layout/navConfig.ts` | yes |
| Save and remove appear on listing cards and search results. | `src/components/listings/ListingCard.tsx`; `src/components/listings/SavePropertyButton.tsx`; `src/routes/search.tsx`; `docs/saved-properties/demo-script.md` | no |
| Shortlist ownership is restricted to the signed-in investor. | `src/server/saved-properties.ts`; `supabase/migrations/20260415000000_saved_properties.sql` | yes |
| The recorded rehearsal result. | `docs/saved-properties/demo-rehearsal.md` | yes |
| The five required CI checks. | `.github/workflows/pr-ci.yml` | yes |

The listing-card evidence supports Save/Remove on property cards, but search-results integration is not present. Ownership evidence exists in branch code and migration policy, but live RLS and database isolation remain unverified.

## Out of scope

- This document does not open the pull request.
- It does not merge `feature/saved-properties` into `main`.
- It does not apply migrations or deploy the application.
- It does not establish that Saved Properties works on the Production URL.
