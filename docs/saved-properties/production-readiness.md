# Saved Properties production-readiness notes

This document is preparation only. The Saved Properties shortlist is not live on
Production until Topic 2 merges and deploys it successfully.

## Same Hobby project

- Reuse the existing Vercel Hobby project documented in
  `docs/vercel-hobby-setup.md`.
- Production deploys from `main`.
- Do not create another Vercel project, GitHub repository, or CI workflow.
- Remain on the free Hobby plan. Do not add cron jobs, Fluid Compute, a long
  `maxDuration`, or paid add-ons for this course.

## Stable Production URL

The exact existing Production URL is:

`https://prei-share-org-repo-five.vercel.app/`

Use this URL for stable Production verification. `localhost`, Preview URLs,
and Vercel dashboard URLs are not the stable Production URL.

Manual browser verification result: **Not checked yet**

## What healthy Production means

- The existing Production URL returns HTTP 200 and renders the application.
- HTTP 404 or `NOT_FOUND` is a failure, even when a deployment build succeeds.
- A successful deployment build does not override or repair a live website
  that is returning 404.
- During Topic 2, review the Production deployment logs for deployments from
  `main`.

## Server adapter reminder

The instructor requires the Nitro server adapter for TanStack Start.
`vite.config.ts` is expected to import Nitro from `nitro/vite` and include the
`nitro()` plugin immediately after `tanstackStart()`:

```ts
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'

export default defineConfig({
  plugins: [
    tanstackStart(),
    nitro(),
  ],
})
```

The exact plugin entry should be the Vite plugin configuration, with
`nitro()` placed immediately after `tanstackStart()`. Missing server
configuration can produce a successful build followed by 404 errors on
Production.

Do not set `outputDirectory` to `dist` as a workaround. Do not install
packages or modify the configuration as part of this preparation.

## Feature branch is not the live shortlist

- Feature: Saved Properties shortlist.
- Current branch: `feature/saved-properties`.
- Reference the
  [feature brief](feature-brief.md) and
  [verification checklist](verification-checklist.md).

Topic 2 must create a pull request, obtain a green `pr-ci` check, receive
human review, merge the pull request into `main`, and confirm the same
Production URL.

A healthy Production website today does not prove that `/saved` is live.

## Secrets stay out of git

Runtime secrets belong in the existing Vercel dashboard and in CI secrets when
needed.

Do not include API keys, passwords, service-role keys, tokens, connection
strings, or `.env` values in this repository or in verification notes.

## Known limitations

There is an unresolved repository/live schema discrepancy: the app's current
listings implementation uses `public.property_listings`, while the documented
live Supabase projects use `public.properties`.

Live Saved Properties functionality is not verified by the existing evidence.
The ownership unit test passed only its direct ownership-comparison cases;
it does not prove live database writes, Row Level Security, authentication,
`/saved`, or browser behavior.

## Out of scope

- Do not recreate `properties`, `property_listings`, pgvector, embedding
  columns, or `match_properties`.
- Do not modify `.github/workflows/pr-ci.yml`.
- Do not merge the feature branch.
