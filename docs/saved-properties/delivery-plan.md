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

## Source document confirmations

These five documents are already written and establish the following decisions;
they are references for delivery, not future deliverables.

| Document | Status | Confirmed Decision |
|---|---|---|
| `docs/handoff/sprint7-topic1-saved-properties-handoff.md` | Written; reviewed | Topic 1 implemented the shortlist on `feature/saved-properties`; Topic 2 must deliver it through review, merge, and Production verification, while resolving its listed risks. |
| `docs/saved-properties/feature-brief.md` | Written; reviewed | The feature is for signed-in investors, reuses the existing application and search resources, and must not recreate tables, CI, or hosting. |
| `docs/saved-properties/verification-checklist.md` | Written; reviewed | Ownership unit tests passed, but live migration, RLS, `/saved`, Save/Remove, and recommendation checks remain unverified or NOT RUN. |
| `docs/saved-properties/production-readiness.md` | Written; reviewed | Production deploys from `main` to the existing Hobby project; Saved Properties is not live there until Topic 2 merges and deploys it. |
| `docs/vercel-hobby-setup.md` | Written; reviewed | The authoritative existing Production URL is `https://prei-share-org-repo-five.vercel.app/`; reuse the single Hobby project and deploy Production from `main`. |

## Delivery sequence

Complete these stages in order:

1. **Sponsor demo:** Demonstrate Save, Remove, the private `/saved` page, and
   More Like This using the existing feature. A demo is not evidence that the
   feature is live on Production.
2. **Open one pull request:** Open a single pull request from
   `feature/saved-properties` into `main`.
3. **Wait for CI:** `.github/workflows/pr-ci.yml` is the existing workflow. It
   already runs dependency installation, typecheck, build, lint, and test.
   Wait for its `pr-ci` check to finish with a green check on the pull request
   before merging. Do not add a second workflow or edit the existing
   `pr-ci.yml` file.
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

`docs/vercel-hobby-setup.md` is the authoritative record of the existing
Production URL. Production deploys from `main` using the same existing Vercel
Hobby project:

`https://prei-share-org-repo-five.vercel.app/`

After deployment from `main`:

- Confirm healthy Production: the URL returns HTTP 200 and the application
  renders successfully.
- HTTP 404 or `NOT_FOUND` is a failure, even if deployment logs report a
  successful build. A response status below 500 is not sufficient evidence
  that the application is healthy.
- Verify Save and Remove, access control and privacy on `/saved`, and More Like
  This using authorized signed-in test accounts.
- Verify that one investor cannot view or change another investor's saved
  properties.
- Do not use localhost, a Preview URL, or a Vercel dashboard URL as Production
  verification or proof of Production readiness.
- Do not create a new GitHub repository or Vercel project.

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
- No new GitHub repository.
- No new Vercel project.
- No recreated listings table, embedding column, or match function.
- No secrets committed to Git.

This is a planning document only. It does not open a pull request, merge,
deploy, apply migrations, or modify application code.
