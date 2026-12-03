# Saved Properties delivery plan — Sprint 7, Topic 2

## Purpose and current status

Sprint 7, Topic 1 implemented the signed-in investor's Saved Properties
shortlist: Save and Remove controls, the private `/saved` page, and More Like
This. Topic 2 delivers that existing feature; it is not a rebuild.

- Existing feature branch: `feature/saved-properties`.
- Production deploys from `main`. The feature branch has not been merged, so
  Saved Properties is not live on Production yet.
- Reuse the existing application, CI workflow, and Vercel Hobby project.

Implementation on the branch does not establish that the database migration,
RLS, or live user flows have been verified. See [Open risks and prerequisites](#open-risks-and-prerequisites).

## Delivery sequence

Complete these stages in order:

1. **Sponsor demo:** Demonstrate Save, Remove, the private `/saved` page, and
   More Like This using the existing feature. A demo is not evidence that the
   feature is live on Production.
2. **Open one pull request:** Open a single pull request from
   `feature/saved-properties` into `main`.
3. **Wait for CI:** Wait for the existing `pr-ci` workflow to finish with a
   green check on that pull request. Do not add a second workflow.
4. **Complete human review:** Use the existing Sprint 6 review documents listed
   below and resolve the findings that block release.
5. **Merge to `main`:** Merge only after CI passes, human review is complete,
   and release-blocking issues are resolved.
6. **Verify Production:** After the Production deployment from `main`, verify
   the feature on the same existing Vercel Hobby Production URL documented
   below.

## Human review requirements

Complete human review using these existing Sprint 6 documents:

- `docs/ci/human-judgment-checklist.md`
- `docs/ci/ai-pr-review-prompts.md`
- `docs/ci/branch-protection-checklist.md`

A passing CI check and AI review suggestions do not replace human approval.
Record and resolve release-blocking findings before merging.

## Production verification

Use the same existing Vercel Hobby project and its Production URL:

`https://prei-share-org-repo-five.vercel.app/`

After deployment from `main`:

- Confirm the application renders successfully and the Production URL returns
  HTTP 200.
- Verify Save and Remove, access control and privacy on `/saved`, and More Like
  This using authorized signed-in test accounts.
- Verify that one investor cannot view or change another investor's saved
  properties.
- Do not use a Preview URL, localhost, or a successful build as proof of
  Production readiness.

Do not report a verification as passed until it has been performed and its
result confirmed.

## Open risks and prerequisites

The feature implementation exists, but the following live behavior and
prerequisites remain unverified in the source documents:

- It is not recorded that the `saved_properties` migration has been
  successfully applied to the database used by Production. Confirm its status
  with the database owner before relying on live Save or Remove.
- The app/feature brief refers to `public.property_listings`, while the
  documented live schema identifies `public.properties` as the existing
  foreign-key target. Resolve this discrepancy; do not assume the schemas
  match or recreate either listings table.
- Live Save and Remove behavior, two-investor RLS isolation, and live
  recommendations still need verification. The `/saved` sign-in gate and
  private-data behavior also need Production verification.
- No confirmed Topic 1 change to `SearchResults.tsx` is documented. Search
  results are expected to share Save/Remove behavior, so determine whether
  integration is missing and resolve that before claiming the flow is covered.
- The ownership unit tests documented as passed only exercise an ownership
  comparison helper. They do not prove migration application, database writes,
  RLS, or browser behavior. Other checks marked NOT RUN remain unverified.

Separate completed implementation from checks that are still pending. Do not
claim migration, RLS, Save/Remove, recommendations, SearchResults integration,
or Production verification passed without evidence.

## Out of scope

- No new application.
- No new or recreated `saved_properties` table.
- No second CI workflow.
- No new Vercel project.
- No recreated listings table, embedding column, or match function.
- No secrets committed to Git.

This is a planning document only. It does not open a pull request, merge,
deploy, apply migrations, or modify application code.
