# PREIshare PR CI: Pipeline Design

**Date:** 2026-12-08
**Written for:** beginners, and for whoever writes the GitHub Actions workflow next.
**Built from:** `docs/ci/pr-pain-and-goals.md` (pain and goals), `docs/ci/ci-concepts-notes.md` (what CI means) and `docs/ci/project-ci-inventory.md` (what the repo really has). Every required check below comes from the inventory. If the inventory does not list it, it is a gap, not a stage.

## Purpose

This is the plain-language design for the automated checks that run on every pull request for the PREIshare dashboard. It is the source of truth for the GitHub Actions workflow written in the next step. It does **not** deploy anything, it does **not** touch Supabase, and it does **not** replace human review. It is a design only. No workflow file exists yet.

## Trigger

- **Event:** `pull_request`. It runs when a PR is opened, when new commits are pushed to it, and when a closed PR is reopened.
- **Branches:** PRs that target `main`, which is the only branch the repo has.
- **Who:** every PR, including ones from forks (the team works from forks, per `AGENTS.md`). The pipeline needs no secrets, so a fork PR runs the exact same steps.
- **Not triggered by:** pushes to `main`, a schedule, or a manual button. Checking only after merge is one of the non-examples in the concepts notes, and the first version stays as small as possible.
- **Goal:** every proposed change gets the same install, check, build loop before the merge discussion continues.

## Shape of the job

One workflow, one job, one Linux runner (GitHub's `ubuntu-latest`), with the stages below as steps in order. One job is enough because the whole recipe took about 22 seconds locally, and splitting it into several jobs would repeat the install in each one. The job gets read-only access to the repository contents and nothing else, and it has a timeout so a hung step cannot run forever (a few minutes is plenty, with the exact number chosen when the YAML is written).

## Ordered stages (happy path)

| # | Stage | What it does | Status for PREIshare |
|---|-------|--------------|----------------------|
| 1 | **Checkout** | Fetches the PR's code onto the empty runner | Required |
| 2 | **Setup Node** | Installs the one Node version the repo names, and turns on the npm download cache | Required, but the version is an open question (see below) |
| 3 | **Install** | `npm ci`, a clean install exactly as `package-lock.json` says | Required |
| 4 | **Lint** | Style and common-bug check with ESLint | Required. Added 2026-12-08, once the team approved ESLint (before that it was a gap) |
| 5 | **Typecheck** | `npm run typecheck` | Required |
| 6 | **Test** | Automated unit tests with Vitest | Required. Added 2026-12-08, once the team approved Vitest (before that it was a gap) |
| 7 | **Build** | `npm run build` | Required |

So the pipeline is seven steps: checkout, setup Node, install, lint, typecheck, test, build. Until 2026-12-08 stages 4 and 6 were empty slots, because the repo had no lint or test tools. Isaac approved ESLint and Vitest as new dev dependencies, so both stages now run real scripts. A stage must never be filled with a fake step, and any future stage needs a real script first.

**Why this order.** Install comes before anything that needs `node_modules`. Typecheck comes before build because it is the faster and clearer failure, and a reviewer should see "type error in this file" before a long bundler error. Lint, if it ever exists, would sit next to typecheck, before tests and build. Test, if it ever exists, would sit before build.

## Commands / scripts (from inventory)

| Stage | Script or command (from `project-ci-inventory.md`) | Required on PR? |
|-------|-----------------------------------------------------|-----------------|
| Install | `npm ci` (an npm command, not a `package.json` script) | Yes |
| Lint | `npm run lint`, which runs `eslint .` (added 2026-12-08) | Yes |
| Typecheck | `npm run typecheck`, which runs `tsc --noEmit` | Yes |
| Test | `npm run test`, which runs `vitest run` (added 2026-12-08) | Yes |
| Build | `npm run build`, which runs `vite build` | Yes |

**Deliberately not in the pipeline** (all are real scripts or commands, and the inventory says why they stay out):

| Command | Why it is not a gate |
|---------|----------------------|
| `npm run typecheck:errors` | It fails on purpose (exit 2) to prove the types reject bad data. Making it required would turn every PR red |
| `npm run dev`, `npm run preview` | They run until someone stops them. They are not checks |
| `npm run generate-routes` | It regenerates `src/routeTree.gen.ts`. It is not a check, and `build` already rewrites that file |
| `npm audit` | Not a script. It reports 9 findings today, and fixing them means dependency upgrades, which is a separate decision |
| `scripts/seed-property-embeddings.ts` | A manual one-off that needs a service-role key and writes to a real database |

The workflow must call only the names in the first table. If a command is not in this file or in the inventory, the step does not get written.

## Failure policy

- Any required step failing makes the job fail, and the PR shows a red X with the failing step and its log. The steps stop at the first failure, so a failed install never reaches typecheck or build.
- No `continue-on-error: true` on any required step, and no `|| true` tricks on the commands. A check that cannot fail proves nothing.
- There are no optional checks in the first version. If one is added later it must be labeled optional and must not hide a required failure.
- A red run is fixed by pushing a new commit, which starts a new run. Nobody should merge on red without a person understanding why.
- CI only reports whether the automated steps passed. **Humans still decide merge.**
- A workflow file alone cannot block a merge. Blocking needs the "required status check" setting on `main`, which only a repo admin can change (Pain 7). Until then, "red means don't merge" is a team rule.

## Caching intent

- **Yes, cache the npm download cache**, keyed on `package-lock.json`, so repeat PRs download less. The standard way is the cache option of the Node setup step, which needs no extra action and no extra config.
- **No cache of `node_modules`**, and **no cache of build output** (`.output`, `.tanstack`). With `npm ci` taking about 10 seconds, the gain is small and a stale cache could hide a freshness problem, which is the kind of thing CI exists to catch.
- This only records intent. The exact cache setting lands in the YAML.

## Node version

- The repo does not write one down (no `engines`, no `.nvmrc`). The README says 20.19+ or 22.12+ (Vite 8 needs that), `@types/node` is `^22`, and the last local check was on 24.14.1.
- **Proposal for the human to confirm:** Node 22, since it is inside the supported range and matches `@types/node`. Node 24 also works locally, so a person has to choose. This is an open question below, not a decision.
- The design rule is firm even though the number is not: the pipeline uses exactly one Node version, the repo writes it down in one place, and the run log shows it. Writing it down is a small repo change (a `.nvmrc` or an `engines` field). It is a prerequisite for the workflow step, and it is not done in this design.

## Environment and secrets

- The pipeline runs with committed config only. It needs **no secrets and no environment variables**: the inventory confirmed `npm ci`, `npm run typecheck` and `npm run build` pass with no `.env.local`, because the Supabase and embedding code reads its variables only when a request is handled.
- So the workflow has no `env:` block and no `secrets.*` reference. If a future step seems to need one, that step belongs outside this pipeline.
- The names the app reads (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `EMBEDDING_API_KEY`, optional `EMBEDDING_MODEL`) are documented in `.env.example`. None of them may be added to PR CI, and no dummy values are needed.
- Nothing in the job's logs should print a key. With no secrets in the job, there is nothing to leak.
- PR CI never connects to the production Supabase project, or any shared one.

## Explicitly out of scope for this PR pipeline

- **Production or staging deploy.** Vercel stays exactly as it is, and the workflow does not change it.
- **Live Supabase work:** no migrations, no SQL, no data writes or reads against any shared or production project, no seed script, no Row Level Security test runs. Those need keys and are Bucket B in the inventory.
- **Semantic search checks**, which need a paid embedding key and a database.
- **Manual QA, product acceptance, security judgment and the final merge decision.** Those are Bucket C, and they stay with people.
- **AI auto-merge** or unattended approval of PRs. AI review prompts may assist a person later, never replace them.
- **More lint or test tools** beyond ESLint and Vitest, browser end-to-end suites, tests that need a database or secrets, upgrading dependencies, or fixing the `npm audit` findings.
- **Changing branch protection** from the workflow. That is an admin's setting in GitHub.
- **Checking that `src/routeTree.gen.ts` is up to date.** It is a possible later idea, not part of this version.

## Mapping back to PREIshare goals

| Required stage | Inventory rows that drove it | Pains it addresses (`pr-pain-and-goals.md`) |
|----------------|------------------------------|---------------------------------------------|
| Trigger on `pull_request` | Existing CI: none, no `.github/` | 1, 2, 6 |
| Setup Node (one version) | Node version written down: README prose only | 4 |
| Install with `npm ci` | Package manager npm, lockfile `package-lock.json`, Bucket A item 1 | 2, 4 |
| `npm run typecheck` | Scripts table: `typecheck`, Bucket A item 2 | 2, 5, 6 |
| `npm run build` | Scripts table: `build`, Bucket A item 3 | 2, 5, 6 |

- **Pain addressed:** teammates no longer rely on memory to install, typecheck and build before review, and reviewers see green or red on the PR page without checking out the branch.
- **Not answered by this pipeline:** Pain 7 (needs the required-check setting) and Pain 8 (generated file noise).
- **Human boundary:** CI is a consistent signal. Green only means "installs, lints, typechecks, passes its unit tests and builds". Reviewers still own the judgment on product, UX, security and merge.
- **Success signals** from `pr-pain-and-goals.md` (a deliberate type error turns the typecheck red, a broken import fails the build, a known-good PR stays green, the log shows the Node version) are the tests for the workflow once it exists.

## Open questions / gaps

- [x] **Lint:** resolved 2026-12-08. ESLint added with Isaac's sign-off, script `lint`.
- [x] **Test:** resolved 2026-12-08. Vitest added with Isaac's sign-off, script `test`. Tests that need a database stay blocked until a safe test project exists (inventory, Bucket B).
- [ ] **Node version:** confirm 22 or choose another, and decide where it is written (`.nvmrc` or `engines`). Needed before the workflow step.
- [ ] **Required check:** a repo admin has to turn on "require status checks" for `main`. We could not read the current rules (unverified).
- [ ] **Vercel on PRs:** does Vercel's preview build show up as a check on a PR? Unverified. It matters for how the PR page reads once both appear.
- [ ] **Linux runner:** the clean-clone test ran on Windows. The first runner run is the first Linux evidence, including the line-endings note on `src/routeTree.gen.ts`.
- [ ] **`"latest"` ranges:** five TanStack packages use `latest` in `package.json`. `npm ci` follows the lockfile, but a PR that changes the lockfile deserves a close look.
- [x] **Concurrency:** resolved 2026-12-08. Yes: one run per PR, and a newer push cancels the older run (`cancel-in-progress: true`, group = workflow name + PR number). A cancelled run is replaced by the new run, so it is not a failure.

## Sign-off for next step

The workflow `.github/workflows/pr-ci.yml` runs these stages and nothing else: checkout, setup Node with npm caching, `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, on `pull_request` to `main`, no secrets, no deploy. It may not add audit, `typecheck:errors`, e2e tests or anything else from the out-of-scope list. Script names and local commands are in `docs/ci/ci-scripts-notes.md`. The Node version question is still open.
