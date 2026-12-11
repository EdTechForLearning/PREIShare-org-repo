# Saved Properties production-readiness notes

Status: notes only, written before the merge. Update 2026-12-10: the shortlist was merged in PR #2 (merge commit b2133b0) and is now on Production. See `docs/saved-properties/merge-record.md` and `docs/saved-properties/production-deploy-check.md`. The sections below describe the state before the merge.

Date checked: 2026-12-10.

## Same Hobby project

- Host: the existing Vercel Hobby project recorded in `docs/vercel-hobby-setup.md`.
- Do not create a new Vercel project, a new GitHub repo, or a second CI workflow.
- Production deploys from `main` on that one project. The setup doc lists the Hobby limits this course keeps: one Vercel project, no cron jobs, no Fluid Compute, no paid add-ons.

## Stable Production URL

- Production URL: `https://prei-share-org-repo-self.vercel.app/` (copied from `docs/vercel-hobby-setup.md`).
- Use this stable Production URL for later checks. Do not use localhost, a Vercel dashboard URL, or a Preview URL (an address that includes a branch name or a long git hash). The setup doc names one Preview URL as an example of what not to submit.
- What I saw when I checked that URL today, by a command-line request and not a browser window:
  - `/` returned HTTP 200 and the existing starter homepage (page title "TanStack Start Starter"). That is the app Production currently serves.
  - `/saved` returned HTTP 404. That is expected, because the route exists only on the feature branch. It is not a Production fault.
- A real browser check in an incognito window has not been done for this note. Do one before treating Production as confirmed.

## What "healthy Production" means

- Healthy means the Production URL returns HTTP 200 and the existing app renders.
- A 404 (NOT_FOUND), including a 404 on every route, is a failure. "Status below 500" is not success.
- The deployment logs for the Production deployment of `main` are where a later check confirms the publish. Logs that say the build succeeded do not override a live 404.
- After topic 2 merges, a healthy check also includes `/saved`. Signed out, that route should redirect to `/login` and not return 404, because the route would then exist on Production. Signed in, it should show the investor's own shortlist.

## Server adapter reminder

TanStack Start on Vercel needs the Nitro server adapter. `vite.config.ts` currently has `import { nitro } from 'nitro/vite'` and `nitro()` in the plugins list right after `tanstackStart()`, and `nitro` is listed in `package.json`.

If that adapter is missing, the build can still succeed and every route can 404. The setup doc records that this already happened once: the first deploy needed the Nitro fix (commit `9a6d4a3`) before Production stopped returning 404. Do not "fix" a 404 by setting `outputDirectory` to `dist`, because that treats the app as a static export and hides the real problem.

## Feature branch is not the live shortlist

- Feature name: Saved Properties shortlist (see `docs/saved-properties/feature-brief.md`).
- Repo checks already recorded: `docs/saved-properties/verification-checklist.md`.
- Current branch: `feature/saved-properties`.
- This branch is not what Production serves. Topic 2 must open a pull request, wait for a green `pr-ci` check, and get a human review before anyone merges to `main`. A green check means the commands passed. It is not permission to merge.
- A healthy Production URL today does not mean `/saved` is live. The 404 on `/saved` above confirms it is not.

## Secrets stay out of git

- Supabase and other environment variables stay in the Vercel project dashboard and in CI secrets. The setup doc says secrets go in the Vercel dashboard and never in git.
- This file contains no API keys, service-role keys, tokens, or `.env` values, and it names no variable values.
- Do not add a new env var to git to "make Saved Properties work." If the shortlist needs a setting on Production that Production does not already have, add it in the Vercel dashboard.
- I have not checked the Vercel dashboard, so I cannot confirm from here which variables are set on Production.

## Out of scope for this note

- Do not recreate `property_listings`, pgvector, or `match_properties`. The shortlist reuses what Sprint 5 built.
- Do not edit `.github/workflows/pr-ci.yml`.
- Do not merge this branch from this document, and do not deploy from it.
- Do not change `vite.config.ts` as part of this note.
