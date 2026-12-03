# Saved Properties handoff (Sprint 7, topic 1)

**Intended audience:** the sponsor and the person completing Topic 2.

## Sponsor story

A signed-in investor can maintain a private shortlist of saved properties. Other investors must not be able to view or change that shortlist. A hidden Save button is not the security control; access to saved rows must be enforced by the database.

## What is on the branch (not on Production yet)

- **Feature branch:** `feature/saved-properties`.
- Save controls, `/saved`, and More Like This are not expected to be live on Production until Topic 2 merges and deploys the branch.
- More Like This reuses the existing similarity search helper and `match_properties` function; it does not create another search implementation.
- This work did not recreate `properties`, `property_listings`, pgvector, embedding columns, or `match_properties`.

## Privacy decision

Row Level Security on `public.saved_properties` limits authenticated investors to rows whose `user_id` matches their authenticated user ID. Insert, update, and delete rules enforce ownership too, while the Supabase service role remains separate and bypasses RLS.

In sponsor terms: even if someone calls the system directly rather than using the website, the database should only show or change the signed-in investor's own saved properties.

## Files this topic added or changed

Confirmed Topic 1 deliverables documented in the source notes or present in the repository are:

- Feature brief: `docs/saved-properties/feature-brief.md`
- Saved Properties migration: `supabase/migrations/20260415000000_saved_properties.sql`
- Data model documentation: `docs/saved-properties/data-model.md`
- SavedProperty type: `src/types/saved-property.ts`
- SavedProperty barrel export: `src/types/index.ts`
- Server functions: `src/server/saved-properties.ts`
- SavePropertyButton: `src/components/listings/SavePropertyButton.tsx`
- ListingCard integration: `src/components/listings/ListingCard.tsx`
- MoreLikeThis component: `src/components/saved/MoreLikeThis.tsx`
- Saved route: `src/routes/saved.tsx`
- Navigation configuration: `src/components/layout/navConfig.ts`
- Ownership tests: `src/server/saved-properties.test.ts`
- Verification checklist: `docs/saved-properties/verification-checklist.md`
- Production-readiness documentation: `docs/saved-properties/production-readiness.md`

No confirmed change to `src/components/SearchResults.tsx` or another `SearchResults.tsx` file is supported by the supplied documents or by a matching file in the repository. Search-result integration is therefore not listed as changed. The source checklist says listing cards and search-result cards should share the Save behavior, but it does not identify a concrete changed SearchResults file.

`.github/workflows/pr-ci.yml` already existed and was left unchanged.

## What topic 2 must do (in this order)

1. Open a pull request from `feature/saved-properties` into `main`.
2. Wait for a green check from the existing `pr-ci` workflow.
3. Obtain human review using:
   - `docs/ci/human-judgment-checklist.md`
   - `docs/ci/ai-pr-review-prompts.md`
   - `docs/ci/branch-protection-checklist.md`
4. Merge only after the green CI check, human review, and resolution of release-blocking issues.
5. Verify Save, Remove, `/saved`, and More Like This on the same existing Vercel Hobby Production URL documented in `docs/vercel-hobby-setup.md` and `docs/saved-properties/production-readiness.md`.

Do not create a second CI workflow or hosting project.

## Open risks a sponsor can read

- The feature will not appear on the public website until Topic 2 merges and deploys it.
- Investors must never see or change each other's saved properties; live two-investor privacy verification is still pending.
- Saving may fail if the required database change has not been applied to the database used by Production.
- The known properties versus `property_listings` discrepancy remains unresolved. The data-model document identifies `public.properties` as the confirmed live foreign-key target, while the application/feature brief refer to `public.property_listings`.
- Pending live functionality and privacy verification must be completed before anyone claims the feature works in Production.
- No live migration application, live RLS isolation, browser privacy check, or Production behavior check has been claimed as passed by the source evidence.

## Notes this handoff is based on

- `docs/saved-properties/feature-brief.md`
- `docs/saved-properties/data-model.md`
- `docs/saved-properties/verification-checklist.md`
- `docs/saved-properties/production-readiness.md`

## What we did not do

No new application, listings table, embedding column, match function, CI workflow, or Vercel project was created. No secrets, credentials, API keys, tokens, or environment-variable values belong in this handoff.
