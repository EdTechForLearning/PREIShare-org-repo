# CI scripts notes: PREIshare dashboard

**Date:** 2026-12-08
**Written for:** teammates who need to reproduce a failed PR check on their own laptop, using these notes alone.
**Matches:** `.github/workflows/pr-ci.yml` and the `scripts` block in `package.json`. If one of the three changes, update the other two.

## Package manager

- CI uses: **npm**.
- Lockfile: `package-lock.json` (the only one). CI installs with `npm ci`, which fails if the lockfile and `package.json` disagree.
- Node: the workflow uses Node 22. That is a proposal from `docs/ci/pipeline-design.md` and still needs a human to confirm. ESLint 10 and Vitest 5 need Node 22.13 or newer (or 24), which is stricter than the README's "20.19 or newer", so use Node 22 or 24 locally to match CI.

## Scripts CI calls

The job is one workflow, "PR CI", with one job whose id is `ci` and whose display name is `quality` (the name a branch rule requires, see `branch-protection-checklist.md`). It runs these steps in this order, and any failing step stops the job and turns the PR red. No step has `continue-on-error`.

| # | CI step | package.json script | Exact local command | What it checks |
|---|---------|---------------------|---------------------|----------------|
| 1 | Check out repository | (none) | (you already have the code) | Gets the PR's code onto the runner |
| 2 | Set up Node.js | (none) | `node -v` to see yours | Node 22, with the npm download cache |
| 3 | Install dependencies | (`npm ci` is an npm command, not a script) | `npm ci` | Clean install exactly as the lockfile says |
| 4 | Lint | `lint` | `npm run lint` | ESLint recommended rules over the repo's JavaScript and TypeScript |
| 5 | Typecheck | `typecheck` | `npm run typecheck` | `tsc --noEmit`, strict TypeScript across `src/`, `scripts/` and the tests |
| 6 | Test | `test` | `npm run test` | `vitest run`: 3 test files, 20 unit tests, one pass, then exit |
| 7 | Build | `build` | `npm run build` | `vite build`, the production build |

**Order and why** (from `pipeline-design.md`): lint is the cheapest check, so it goes first. Typecheck comes before the tests and the build because a type error is the clearest failure. Tests come before the build because they are faster. The build is last.

**Exact script commands** as they are in `package.json`:

```json
"lint": "eslint .",
"typecheck": "tsc --noEmit",
"test": "vitest run",
"build": "vite build"
```

`vitest run` is the non-watch mode: it runs every test once and exits. (Plain `vitest` stays running and waits for file changes, which would hang the CI job.)

## What was added for lint and test

The repo had no lint or test tools before 2026-12-08 (see `project-ci-inventory.md`). Isaac approved these new dev dependencies, as `AGENTS.md` requires for new libraries:

| Added | Why |
|-------|-----|
| `eslint`, `@eslint/js`, `typescript-eslint` | The lint check. Config is `eslint.config.js`: the recommended JavaScript and TypeScript rules, nothing type-aware |
| `vitest` | The test runner. Config is `vitest.config.ts`: Node environment, tests found at `src/**/*.test.ts` |

Files added: `eslint.config.js`, `vitest.config.ts` and three test files (`src/lib/format.test.ts`, `src/lib/deals.test.ts`, `src/lib/listings/schema.test.ts`). The tests cover plain functions only: money and date formatting, the open-deal rule, and listing validation. They need no database, no network and no secrets.

**Lint ignores** (in `eslint.config.js`): `node_modules`, `dist`, `.output`, `.nitro`, `.tanstack`, the generated `src/routeTree.gen.ts`, and `src/fixtures/invalid-listings.errors.ts` (which is wrong on purpose).

## Reproduce CI locally

From the repo root, with Node 22 (or 24):

1. Get the PR branch: `git checkout <branch>`
2. `npm ci`
3. `npm run lint`
4. `npm run typecheck`
5. `npm run test`
6. `npm run build`

Or as one line, which stops at the first failure just like CI: `npm ci && npm run lint && npm run typecheck && npm run test && npm run build`

Fix the first step that fails, run the line again until it passes, then push. A new push starts a new CI run. If a check fails in CI but passes on your laptop, the usual suspects are a different Node version, files left over from earlier runs (delete `node_modules` and run `npm ci` again), or a file you did not commit.

## Intentional gaps

- **No browser end-to-end suite** in PR CI. It would be slow and flaky, and it is not needed for this stage.
- **No tests that touch Supabase or the embedding service.** Anything needing a database, a service-role key or `EMBEDDING_API_KEY` stays out until a safe test project exists (inventory, Bucket B). That includes the Row Level Security checks and semantic search.
- **Test coverage is thin on purpose.** Only pure functions are tested. Routes, components, server functions and `src/lib/property-search.ts` have no tests yet. Green means "these 20 tests pass", not "the app is tested".
- **Lint is the recommended rule set only.** There is no React-specific lint plugin and no formatter such as Prettier. Adding either is a new dependency and needs sign-off.
- **`npm run typecheck:errors` is not run in CI.** It fails on purpose (9 expected errors, exit 2) to prove the types reject bad data. Never make it a required check.
- **`npm audit` is not run in CI.** It reports 9 vulnerabilities (the same 9 before and after the new tools were added), and fixing them is a separate dependency decision.
- **No secrets, no `env:` block, no deploy.** Vercel stays as it is, and a person still decides whether to merge.
- **GitHub does not block merging on a red check by itself.** That needs the "require status checks" setting on `main`, which an admin turns on. Until then, "red means don't merge" is a team rule.

## Scripts in package.json that CI does not call

| Script | Command | Why not |
|--------|---------|---------|
| `dev` | `vite dev --port 3000` | Runs until stopped |
| `preview` | `vite preview` | Runs until stopped |
| `generate-routes` | `tsr generate` | Regenerates `src/routeTree.gen.ts`, and is not a check |
| `typecheck:errors` | `tsc -p tsconfig.errors.json --noEmit` | Fails on purpose, see above |
