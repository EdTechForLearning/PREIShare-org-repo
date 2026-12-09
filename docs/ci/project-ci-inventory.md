# PREIshare dashboard: CI project inventory

**Date:** 2026-12-08
**Written for:** teammates and a mentor, including beginners, and for the pipeline design step that comes next.
**Status:** facts only. It has no workflow file and no secret values. Everything below was read from the repo at commit `369620e` on 2026-12-08. The three commands were last run in a clean clone on 2026-12-06 (see `pr-pain-and-goals.md`), and `npm run typecheck` was re-run in the working tree today (exit 0).

> **Update 2026-12-08:** this file is a snapshot of the repo before ESLint and Vitest were added. Lint and test were MISSING when it was written. Isaac then approved both tools, and the scripts `lint` and `test` now exist. See `docs/ci/ci-scripts-notes.md` for the current script list. The rest of this file is left as it was.

## Purpose

This lists what the repo can run automatically on a GitHub-hosted runner for pull requests, what would need secrets or outside services, and what stays with people. The pipeline design step must use only the package manager and script names found here. If a check is not in this file, it does not exist yet.

## Repo facts

- **Package manager:** `npm`. The README says so too: "Do not mix in pnpm or yarn."
- **Lockfile present:** `package-lock.json` (lockfileVersion 3). It is the only lockfile, so there is no multiple-lockfile conflict. (`package.json` does contain a `pnpm.onlyBuiltDependencies` block, which npm ignores. It is a leftover from the scaffold, not a sign that the team uses pnpm. Flagged in the risks section.)
- **Node/TypeScript app signals:** `package.json` (`"type": "module"`), `tsconfig.json` (strict, `noEmit`), `src/`, `src/routes/`, `src/router.tsx`.
- **Framework signals:** React 19 and TanStack Start. Seen in `package.json` dependencies (`react`, `@tanstack/react-start`, `@tanstack/react-router`), in `vite.config.ts` (plugins `tanstackStart()`, `nitro()`, `viteReact()`, `tailwindcss()`), and in the file routes under `src/routes/`. `app.config.ts` only re-exports `vite.config.ts`.
- **Backend signals:** Supabase. `@supabase/supabase-js` and `@supabase/ssr` in dependencies, `src/lib/supabase.client.ts`, `src/lib/supabase.server.ts`, and three SQL files in `supabase/migrations/`.
- **Test runner:** none found. No vitest, jest or playwright in `package.json`, no config files, and no `*.test.*` or `*.spec.*` files tracked in git.
- **Lint tool:** none found. No eslint or prettier in `package.json`, and no config files for them.
- **Node version written down:** only as README prose ("20.19 or newer, or 22.12 or newer", last checked with Node 24.14.1). There is no `engines` field, no `.nvmrc` and no `.node-version`.
- **Existing CI:** none. There is no `.github/` folder.

## Scripts discovered in package.json

The exact `scripts` block:

```json
"scripts": {
  "dev": "vite dev --port 3000",
  "generate-routes": "tsr generate",
  "build": "vite build",
  "preview": "vite preview",
  "typecheck": "tsc --noEmit",
  "typecheck:errors": "tsc -p tsconfig.errors.json --noEmit"
}
```

| Script name | Exact command (from package.json) | Role |
|-------------|-------------------------------------|------|
| `dev` | `vite dev --port 3000` | start/dev server (long-running, interactive, not a CI check) |
| `generate-routes` | `tsr generate` | regenerates `src/routeTree.gen.ts` (not a check) |
| `build` | `vite build` | build |
| `preview` | `vite preview` | serves a finished build (long-running, not a CI check) |
| `typecheck` | `tsc --noEmit` | typecheck |
| `typecheck:errors` | `tsc -p tsconfig.errors.json --noEmit` | negative test for the types. Fails on purpose (exit 2), so it must not be a gate |

There is no `install` script. Installing is the package manager's own command, `npm ci` (clean install from the lockfile). `npm ci` is a command, not a script name from `package.json`.

Missing common checks:
- typecheck: present as `typecheck` (`tsc --noEmit`)
- build: present as `build` (`vite build`)
- lint: **MISSING** (no script, no tool, no config)
- test: **MISSING** (no script, no tool, no test files)

## Bucket A: headless-safe on GitHub-hosted runners

These need only a clean checkout, the lockfile install and public tooling. None of them reads a secret. The build was confirmed to pass with no `.env.local` and no environment variables, because the code that reads Supabase variables (`src/lib/supabase.server.ts`) only runs when a request is handled, not while building.

Order for this repo: install, then typecheck, then build. (There is no lint or test step to place.)

1. **Install with `npm ci`.** Installs exactly what `package-lock.json` says. It fails if the lockfile and `package.json` disagree, which is useful. About 10 seconds in a clean clone. Answers Pains 1, 2 and 4 (nothing carried over from a laptop).
2. **`npm run typecheck`** (`tsc --noEmit`). Proves the TypeScript types agree across the app, including `src/routes/`, `src/lib/` and `scripts/` (the `tsconfig.json` include pattern is `**/*.ts` and `**/*.tsx`). About 5 seconds, passes today. Answers Pains 2 and 6 and covers the part of Pain 5 that Vercel's build does not (Vercel builds but does not typecheck).
3. **`npm run build`** (`vite build`). Proves the app compiles and bundles. About 7 seconds, passes today. Runs last because a type error is the quicker, clearer failure to see first.

Not part of Bucket A on purpose:
- `npm run typecheck:errors` exits with an error by design. It stays out of the gate.
- `npm run dev`, `preview` and `generate-routes` are not checks. (`build` already rewrites `src/routeTree.gen.ts`. Whether CI should look at that is open, see below.)
- `npm audit` is not a script. It reports 9 vulnerabilities today (1 critical, 6 high, 2 moderate). Fixing them means dependency upgrades, a separate decision, so it is not a gate.

## Bucket B: needs secrets, env, or external services

Do not put these in the first PR CI job.

| Check or step | Why it is not headless-safe | What would be required later |
|---------------|-----------------------------|------------------------------|
| Any test that signs in or reads and writes properties | Needs a real Supabase project and its keys (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). A shared database from CI would also mix test data with real data | A separate Supabase test project, protected GitHub secrets, and a plan for who owns the test data |
| Row Level Security checks (the cross-sponsor tests in `docs/security-verification-checklist.md`) | Run against a live database with throwaway accounts created through the admin API, which needs `SUPABASE_SERVICE_ROLE_KEY`. Those test scripts also live outside the repo (not saved) | Save the scripts in the repo, a dedicated test project, and a team decision on holding a service-role key in CI. That key bypasses RLS |
| `scripts/seed-property-embeddings.ts` (run by hand with `node --env-file=.env.local ...`) | Needs `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SEED_OWNER_EMAIL` and `EMBEDDING_API_KEY`, and it writes to a real database and calls a paid service | Stays a manual, one-off script. It should not run on pull requests |
| Semantic search at `/search` and `POST /api/properties/search` | Needs `EMBEDDING_API_KEY` (a paid, rate-limited provider account) and a database with the `match_properties` function and embedded rows | Mocked embeddings for a test, or a protected secret with a spending limit. Note a PR from a fork does not receive repo secrets |
| Applying SQL in `supabase/migrations/` | There is no migration runner or Supabase CLI config. The files are pasted into the Supabase SQL Editor by hand | A deliberate decision to adopt the Supabase CLI and a staging project. Never against production from a PR |
| Deploying or checking the Vercel preview or production site | Needs Vercel's own account and settings. Production deploys from `main` per `docs/vercel-hobby-setup.md` | Out of scope for Sprint 6. Vercel stays as it is |

## Bucket C: human judgment (not a green checkmark)

CI must not pretend to decide any of these:

- Whether the change is the right product behavior, and whether the UX is good.
- Security intent: whether a sign-in, session or Row Level Security design is sound. A green build says nothing about it.
- Data handling decisions, such as what a listing exposes or which fields are embedded and sent to the embedding provider.
- Whether the Vercel preview or production site works once hosted. The earlier 404 incident passed its build.
- Whether to merge. Green means only "installs, typechecks and builds".
- Whether the check is required before merging. That is a GitHub repository setting changed by an admin, and a workflow file alone cannot block a merge.
- Whether to add lint and test tools, and which ones. New libraries need explicit human sign-off (`AGENTS.md`).
- Whether and when to deal with the 9 audit findings.
- Anything an AI reviewer suggests. A person stays accountable, and there is no AI auto-merge.

## Supabase / env caveats for CI

- **Env var names the app reads** (names only, values never committed). Browser-safe: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Server-only: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `EMBEDDING_API_KEY`. Optional: `EMBEDDING_MODEL`. Seed script only: `SEED_OWNER_EMAIL`. Also `NODE_ENV`, which the tooling sets itself (it controls the cookie `secure` flag). `.env.example` lists all of these as placeholders except `NODE_ENV`.
- **Why a clean runner does not fail on them:** the Supabase and embedding code reads these names inside functions at request time, and throws "Missing ..." only then. Nothing reads them at import time or during `vite build`. This is why `npm ci`, `npm run typecheck` and `npm run build` pass with no environment.
- **Local-only or dashboard-only steps:** `.env.local` (ignored by git, exists only on laptops), pasting the three SQL files into the Supabase SQL Editor, setting Vercel environment variables (Production scope), and running the seed script by hand.
- **Recommendation for Sprint 6 PR CI:** keep the first pipeline on Bucket A only (`npm ci`, `npm run typecheck`, `npm run build`), with no secrets and no `env:` block. Say plainly in the check and handoff that lint and tests are MISSING.

## Risks and open questions

- **Lockfile:** only one, so no conflict. The leftover `pnpm` block in `package.json` is harmless but could confuse a reader or an agent into writing a pnpm workflow. The pipeline must use npm.
- **`latest` version ranges.** Five TanStack packages use `"latest"` in `package.json`. `npm ci` follows the lockfile so runs are repeatable, but anyone running `npm install` or `npm update` can move them, and a lockfile change shows up in a PR.
- **Node version is unchosen.** The README says 20.19+ or 22.12+ (Vite 8 needs that), and it was checked on 24.14.1 on Windows. `@types/node` is `^22`. A human has to pick one version to write down, and the pipeline has to use the same one.
- **Linux is untested.** The clean-clone run was on Windows. The first runner run is the first Linux evidence, including the line-endings note on `src/routeTree.gen.ts`.
- **`src/routeTree.gen.ts`** is committed and `build` rewrites it. Whether CI should check that it is up to date is undecided and probably out of scope.
- **`tsconfig.json` includes `scripts/`** and everything matching `**/*.ts`, so the typecheck also covers the seed script. That is fine, but new scripts get checked too.
- **`README.md` is stale on one point.** It says "No database, API keys, or `.env` file is needed", while the app now needs Supabase variables to run (not to build). The CI docs should not copy that line. Fixing the README is a separate change.
- **Interactive or network-dependent scripts:** `dev` and `preview` run until stopped, so neither belongs in CI. No script needs a browser or the network except `npm ci` (package registry).
- **Not verified:** whether the team repo's `main` has branch protection or required checks, and whether Vercel's builds appear as checks on a PR. Both need admin access.
- **Vulnerabilities:** `npm audit` reports 9. Not a gate, but visible to anyone who looks.

## Link back to earlier docs

- **Pain and goals addressed by Bucket A** (`docs/ci/pr-pain-and-goals.md`):
  - Pains 1 and 2: the checks run on their own instead of only when someone remembers.
  - Pain 4: a clean runner and a lockfile install remove laptop leftovers. The Node version still needs to be written down.
  - Pain 5: the typecheck adds what Vercel's build does not do.
  - Pain 6: a reviewer sees green or red on the PR page before starting.
  - Not answered by Bucket A: Pain 3 (no lint or test, so MISSING), Pain 7 (needs the required-check setting) and Pain 8 (generated file noise).
- **CI idea used** (`docs/ci/ci-concepts-notes.md`): automated checks on every pull request, on a clean shared machine, before merge, with a failure showing up red where the whole team can see it. The non-examples there (a fake lint step, `typecheck:errors` as a required check, a workflow that never triggers on PRs) all map to the "not a gate" items above.

## Source files inspected

- `package.json` (scripts block quoted above, dependencies, the `pnpm` block)
- `package-lock.json` (only lockfile, lockfileVersion 3)
- `tsconfig.json`, `tsconfig.errors.json`, `tsr.config.json`, `vite.config.ts`, `app.config.ts`
- `README.md` (prerequisites and install sections)
- `.env.example`, `.gitignore`
- `src/lib/supabase.server.ts`, `src/lib/supabase.client.ts`, `src/lib/embeddings/generate.ts`, `scripts/seed-property-embeddings.ts` (for which variables are read, and when)
- `supabase/migrations/` (three SQL files)
- `src/routes/`, `src/router.tsx` (file routes)
- Tracked file list from `git ls-files` (no `.github/`, no lint or test config, no test files, no `.nvmrc`)
- `docs/ci/pr-pain-and-goals.md`, `docs/ci/ci-concepts-notes.md`, `docs/security-verification-checklist.md`, `docs/vercel-hobby-setup.md`
