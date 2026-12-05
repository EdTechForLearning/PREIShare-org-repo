# Branch protection checklist — PREIshare `main`

*Written 2026-11-28 (no course template; built from `docs/ci/pipeline-design.md`,
`.github/workflows/pr-ci.yml` and `docs/ci/ai-pr-review-prompts.md`).*

## Purpose
Branch protection is the GitHub setting that turns CI from a signal into a gate: with it on, a PR
with a red X can't be merged. Without it, CI only reports, and stopping a bad merge depends on
the reviewer remembering to look.

**Plain words:** CI is the spell-checker. Branch protection is the rule that says "you can't hand
the essay in while the spell-checker shows errors." A human (the teacher) still reads it.

## Where the setting lives
GitHub → repo `PREIShare-org-repo` → **Settings → Branches** (or **Rules → Rulesets**) → rule for
`main`. Only a repo admin can change it.

## Check name to require
| Workflow (`name:`) | Job id | Check name GitHub shows | Required? |
|---|---|---|---|
| `PR CI` | `pr-checks` | **`PR checks`** | Yes |
| (planned) optional audit job | — | e.g. `Dependency audit (optional)` | **No**, it fails today (25 findings, 22 high) |

GitHub only offers a check in the "required" picker **after it has run at least once** on a PR.
So open one draft PR first, then pick `PR checks`.

## Settings to turn on for `main`
| # | Setting | Value for PREIshare | Why |
|---|---|---|---|
| 1 | Require a pull request before merging | On | No more pushing straight to `main` (most past work did) |
| 2 | Required approvals | 1 | A named human approves; CI and AI never do |
| 3 | Dismiss stale approvals when new commits are pushed | On | An approval covers the code it saw, not later changes |
| 4 | Require status checks to pass | On, check **`PR checks`** | The red X blocks the merge button |
| 5 | Require branches to be up to date before merging | On (decision) | CI ran against the latest `main`, not an old copy |
| 6 | Block force pushes | On | History can't be rewritten |
| 7 | Block deletion of `main` | On | |
| 8 | Do not allow bypassing the rules (include admins) | Decision | Strict is safer; but a solo admin may lock themselves out |
| 9 | Auto-merge | **Off** | CI ≠ merge decision; a human clicks merge |

## Things that stay human (not settings)
- Reading migrations, RLS policies and `SECURITY INVOKER` functions.
- Where secrets are used (service-role key server-only, nothing in `VITE_` vars).
- Whether the change matches what the client asked for.
- The approve and merge click.

## Readiness gaps (before switching it on)
- [x] **First real Actions run.** Done 2026-11-28 on fork PR #2: the first run failed at Install
      (lockfile, fixed), and the re-run was green:
      https://github.com/oakshone/PREIShare-org-repo/actions/runs/46182425898/job/141094752381?pr=2.
      `PR checks` can now be picked as a required check (in the fork; it hasn't run on the org repo).
- [ ] **Concurrency not set.** A new push doesn't cancel the older run, so two runs can show at
      once. Add a `concurrency:` block with `cancel-in-progress: true` (workflow edit, needs a yes).
- [ ] **Stale comments in `pr-ci.yml`** (header still says "Scaffold only…").
- [ ] **Push to `main` isn't checked.** The workflow only runs on `pull_request`. Setting #1 fixes
      this by making PRs the only way in.
- [ ] **Solo-team risk.** With 1 required approval and no second reviewer, nobody can merge.
      Decide who the reviewer is (mentor? teammate?) or allow admin bypass for now.
- [ ] **Private-repo plan limits.** Branch protection on a private repo may need a paid GitHub
      plan. Check the repo's visibility and plan in Settings.
- [x] **Current status checked.** Not protected: no rule on `main` (confirmed in Settings →
      Branches, 2026-11-28).
- [ ] Mentor go-ahead (`docs/onboarding/first-contribution-plan.md`).

## How to verify it works (after switching it on)
1. Open a draft PR with a small planted lint error.
2. Expect: `PR checks` fails, and the merge button says the required check hasn't passed.
3. Fix and push. Expect: `PR checks` passes, and the merge still waits for 1 approval.
4. Close the test PR without merging.
