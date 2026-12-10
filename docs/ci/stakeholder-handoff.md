# PREIshare Sprint 6: Stakeholder Handoff

**Audience:** PREIshare product owners, tech leads and reviewers
**Sprint goal:** Continuous integration (CI) on every pull request, plus AI-assisted review that does not replace human judgment
**Date:** 2026-12-10
**Author:** Isaac B
**Status in one line:** the automated check is built and passes on a local dry-run, but it has **not yet run on a real pull request on GitHub**, and nothing is enforced until an admin turns on the required check.

A **pull request (PR)** is a proposed change waiting for review on GitHub. **CI** means a machine runs the same checks on every PR, the same way each time.

---

## Short version

Every PR into `main` is set up to get one automatic check, called `quality`. It installs the project from scratch, then runs lint (style and common mistakes), typecheck (do the types agree), 20 unit tests, and the production build. If any step fails, the PR shows a red X and says which step. Nobody has to remember to run these on their own laptop.

What this does not do is decide anything. A green check means "these five automated steps passed". It does not mean the feature is right, safe or ready. People still review the change, handle keys and secrets, and decide whether to merge. The AI review prompts we wrote help a reviewer read faster, and they never approve or merge anything.

Two things are still open before this protects `main`: the check has never run on a real PR (it is registered on GitHub but has 0 runs), and an admin has to turn on the "required check" setting. Section 8 lists what to do next.

---

## 1. Client story recap (why we did this)

Before this work, nothing ran in the cloud when a PR was opened. Whether the change installed, typechecked and built depended on the author remembering to run the commands, and reviewers had to check out the branch themselves to find out. The repo had no lint or test tools at all, and no `.github/` folder.

**What changed:** the repo now has a GitHub Actions workflow (`.github/workflows/pr-ci.yml`) that is set to run the same checks on every PR into `main`, plus lint and test tools that did not exist before. Humans still decide whether a change is right for the product and whether it is safe to merge.

**Source notes:** `docs/ci/pr-pain-and-goals.md`, `docs/ci/pipeline-design.md`

---

## 2. What is automated on every pull request

One workflow ("PR CI"), one job (**`quality`**), on a GitHub-hosted Linux machine. These steps run in this order, and the first failure stops the job:

| # | Step name in `pr-ci.yml` | What runs | What it catches |
| --- | --- | --- | --- |
| 1 | Check out repository | Gets the PR's code | (setup) |
| 2 | Set up Node.js | Node 22, with the npm download cache | (setup) |
| 3 | Install dependencies | `npm ci` | The project does not install cleanly from the lockfile |
| 4 | Lint | `npm run lint` (ESLint) | Common code mistakes and style problems |
| 5 | Typecheck | `npm run typecheck` (`tsc --noEmit`) | Types that do not agree across the app |
| 6 | Test | `npm run test` (Vitest, one pass) | A broken rule in the 20 unit tests |
| 7 | Build | `npm run build` (`vite build`) | Code that does not compile into the app |

| Item | Setting | Where defined |
| --- | --- | --- |
| Trigger | Pull requests into `main` that are opened, updated with a new commit, or reopened. Pushes straight to `main` do not trigger it | `.github/workflows/pr-ci.yml` |
| Overlapping runs | A new push cancels the older run for the same PR, so the page shows the latest result | same |
| Permissions | Read-only access to the repository. No secrets, no environment variables | same |
| Script names and local commands | The same five commands anyone can run on their laptop | `docs/ci/ci-scripts-notes.md` |
| Failure behavior | The job turns red with the failing step and its log. Merging is only blocked once an admin turns on the required check | `docs/ci/branch-protection-checklist.md` |

**Plain-language summary:** if the install, lint, types, tests or build break, the PR shows a failed check. The author should fix it and push again, not skip the check.

**What CI does *not* do (by design):**
- It does not deploy anything. Vercel is unchanged.
- It does not touch Supabase or any database, and it does not call the embedding service.
- It does not approve product or UX decisions, and it does not replace reading the change.
- It does not use secrets, so there is nothing to print in the logs.
- It does not run `typecheck:errors`, which fails on purpose, or `npm audit`.

---

## 3. What humans still decide

| Decision | Owner | Why it stays human |
| --- | --- | --- |
| Merge approval | Reviewer / maintainer | A green check proves five steps passed, not that the feature is right |
| Product fit and UX | Product owner / reviewer | A machine cannot judge what users need |
| Security-sensitive changes (sign-in, sessions, Row Level Security, data handling) | Reviewer | No automated test covers these today |
| Using the AI review prompts | Reviewer | AI suggestions can miss context, security nuance or product intent |
| Secret and environment configuration | Maintainer | Keys must never live in the workflow file or a PR description |
| Enabling required status checks | Repo admin | It is a GitHub repository setting, and a YAML file cannot do it |
| Which Node version to use | Tech lead | The workflow uses Node 22 as a proposal, and nothing in the repo pins it yet |
| Adding more tools or tests | Tech lead | New libraries need explicit sign-off (`AGENTS.md`) |
| Looking at the Vercel preview | Reviewer | An earlier build passed while the hosted site returned a 404 |
| Accepting a failing check | Tech lead | A red result should be fixed, not ignored. No flaky tests have been seen yet, but the tests are few |

**AI-assisted review boundary:**
The prompt pack in `docs/ci/ai-pr-review-prompts.md` has three prompts: a plain-language diff summary, risk flags for sign-in, Supabase access, migrations, secrets and cost, and a list of questions for the reviewer. Each one forbids the assistant from approving, saying "LGTM", telling anyone to merge, saying the code is safe, or claiming CI passed. A human must still approve or request changes. The AI's output is advice, not a merge vote, and treating it as one would be a process failure.

---

## 4. How to enable branch protection (operator checklist)

This needs **admin rights on the team repo** (`EdTechForLearning/PREIShare-org-repo`), which the author may not have. We could not read the current rules (GitHub's public API returned 401), so we do not know what is already set. The full steps are in `docs/ci/branch-protection-checklist.md`. In short:

1. Open a real PR into `main` first, so GitHub shows the check and the admin can copy its exact name.
2. Protect `main`.
3. Require status checks to pass before merging, and select **`quality`** (it appears on a PR as "PR CI / quality"). Do not rename the job without changing the rule, or every PR will wait on a check that never reports.
4. Consider "require branches to be up to date before merging", and require a PR with at least one human approval.
5. Do not require `typecheck:errors`, `npm audit`, or the Vercel check yet (the Vercel check has not been confirmed on PRs).

**Status after verification:** [x] Not enabled yet (not confirmed by anyone) / [ ] Enabled on main. **Date enabled and by whom:** [fill in once an admin does it]
**Evidence:** see `docs/ci/e2e-verification-log.md`, section 3.

---

## 5. Known limits and risks (honest scope)

These are limits we saw or designed around, not general CI advice.

| Limit | Impact | Recommended next action |
| --- | --- | --- |
| **The workflow has never run on GitHub** | Everything about triggers, the check name, caching and cancellation comes from reading the file, not from a real run. It is registered on the fork with 0 runs, and it is not on the team repo | Open a draft PR into `main` and confirm the check appears and passes |
| **Node and operating system mismatch** | The dry-run used Node 24 on Windows. CI is set to Node 22 on Ubuntu. ESLint and Vitest need Node 22.13 or newer | Confirm the Node version, write it in the repo, and watch the first real run |
| **Thin tests** | Only 20 tests, all for plain functions (formatting, the open-deal rule, listing validation). Nothing tests pages, sign-in, Supabase access or search, so green does not mean the app works | Add tests for the riskiest areas in a later sprint, with sign-off for any new tool |
| **Secrets and Supabase / external services** | PR CI uses no secrets, so it cannot run anything that needs the database, the service-role key or the embedding key (Row Level Security checks, semantic search, the seed script) | Decide whether a separate test project and protected secrets are worth it. Never commit `.env` |
| **Branch protection unverified** | Until the required check is on, a red PR can still be merged | Admin follows the checklist |
| **Another open PR on the same files** | Team PR #26 ("Ci/pr checks", by `oakshone`, open since 2026-11-28) changes `.github/workflows/pr-ci.yml` and many `docs/ci/` files. Whoever merges second will get a conflict | Talk to the PR's owner before either merges |
| **AI review trial was not independent** | The dry-run was done by the same model and session that drafted the prompts, on a made-up diff | Repeat it with a fresh chat assistant on a real PR |
| **Prompt rules are copied, not shared** | The hard rules are repeated in three prompts, so one can drift when edited | Keep them aligned (see the log) or move them into one shared block |
| **Local vs CI script drift** | A command that works only on one laptop would break the gate | Keep the scripts in `package.json` and `docs/ci/ci-scripts-notes.md` in step with `pr-ci.yml` |
| **Flaky tests** | Not seen. The 20 tests are fast and have no network or database | Fix or quarantine a flaky test if one appears. Do not switch off the workflow |
| **Other items** | `npm audit` still reports 9 vulnerabilities (not a gate). The workflow file has not been checked by `actionlint`. The build rewrote the generated `src/routeTree.gen.ts` with line endings only on Windows | Handle as separate follow-ups |

---

## 6. Verification snapshot

From `docs/ci/e2e-verification-log.md`, run on 2026-12-10 against `main` at `0a9af04`:

- **PR opened / workflow triggered:** **no.** No PR was opened, because opening one needs a pushed branch. GitHub shows the workflow registered on the fork with 0 runs. **Run link:** none.
- **Expected steps ran in order:** **yes, locally only.** In a fresh clone, `npm ci`, lint, typecheck, test and build all passed in about 37 seconds (Windows, Node 24.14.1). Not yet seen in GitHub Actions.
- **Intentional failure experiment:** **yes, locally.** A type error, a lint error, a failing test and a broken import each turned their own step red with a clear message, and a failed step stopped the later ones. Not yet tried on a real PR.
- **AI review prompt trial:** **yes, with limits.** Prompt 2 on a made-up risky diff produced six sensible flags, ignored an instruction planted in the diff, and never approved or advised a merge. A human (Isaac) still makes the call, and the run was not independent.
- **Fix cycles:** one. The prompts' hard rules had drifted, so a rule about unverified claims and a "do not invent" rule were added to all three. No command or script needed fixing.
- **Blockers found:** no failing command. The open gaps are in section 5, mainly that there has been no real run and no branch protection.

---

## 7. Artifact index (where everything lives)

| Artifact | Purpose |
| --- | --- |
| `docs/ci/pr-pain-and-goals.md` | Original PR pain and success goals |
| `docs/ci/ci-concepts-notes.md` | Plain explanation of what CI is |
| `docs/ci/project-ci-inventory.md` | What the repo can run automatically, what needs secrets, what stays human |
| `docs/ci/pipeline-design.md` | The planned stages before the workflow existed |
| `.github/workflows/pr-ci.yml` | The live PR CI workflow (job `quality`) |
| `docs/ci/ci-scripts-notes.md` | Scripts CI relies on, and how to reproduce it locally |
| `docs/ci/branch-protection-checklist.md` | Admin steps to require the check |
| `docs/ci/ai-pr-review-prompts.md` | Human-in-the-loop review prompts |
| `docs/ci/e2e-verification-log.md` | Evidence of what was actually run, and what was not |
| `docs/ci/stakeholder-handoff.md` | This handoff |
| `package.json`, `eslint.config.js`, `vitest.config.ts`, `src/**/*.test.ts` | The lint and test tools and the 20 tests added for this sprint |

---

## 8. What should roll into the next Sprint 6 topic

In priority order:

1. **Prove the loop on GitHub.** Talk to the owner of team PR #26 first, then open a draft PR into `main`. Confirm the check shows as "PR CI / quality", runs the seven steps, passes on Node 22 on Ubuntu, and that a new push cancels the older run.
2. **Turn on branch protection** with the real check name (checklist), and confirm a red PR cannot be merged.
3. **Write the Node version in the repo** (one place, such as `.nvmrc` or `engines`) so laptops and CI match.
4. **Widen test coverage where it matters:** sign-in and route protection, listing access rules, and the search route. Decide on a test database or mocks, and a policy for secrets in CI. Any new tool needs sign-off.
5. **Repeat the AI review trial** in a fresh chat assistant on a real PR, then refine the prompts, and consider one shared block for the hard rules.
6. **Smaller follow-ups:** check the workflow with `actionlint`, confirm whether Vercel shows up as a PR check, decide what to do about the 9 `npm audit` findings, and fix the stale README line that says no `.env` is needed.

---

## 9. One-paragraph executive summary

PREIshare now has a pull-request workflow, built and verified locally but not yet run on GitHub, that is set up to install the project from scratch, then lint, typecheck, run 20 unit tests and build on every PR into `main`, so broken changes fail on the PR page instead of on a teammate's laptop. AI review prompts can speed up reading a PR, but merge decisions, secret handling and product judgment stay with people. An admin should turn on the required check `quality` using the checklist, and the next step is to open a real draft PR to prove it works, then close the gaps listed above: Node version, thin tests, coordination with team PR #26, and policy for secrets and external services.
