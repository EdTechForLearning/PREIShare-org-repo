# Branch protection checklist (PREIshare PR CI)

**Date:** 2026-12-08
**Written for:** maintainers of the team repo (`EdTechForLearning/PREIShare-org-repo`) who have admin rights on GitHub.
**Status:** a handoff only. **Branch protection has not been enabled or checked by the author.** The author works from a fork and may not have admin rights on the team repo, and GitHub's branch rules for it could not be read (see `pr-pain-and-goals.md`, Pain 7). Everything below is a request for a maintainer to do and confirm. **Update 2026-12-10:** a rule was saved on the author's fork only, not on the team repo. The "Enforcement record" at the bottom of this file says exactly what saved.

## Purpose

The workflow `.github/workflows/pr-ci.yml` shows a green or red result on every pull request. On its own, a workflow file cannot stop anyone from merging a red PR. Only a repository setting ("require status checks to pass before merging") can do that, and only an admin can change it. This checklist connects the two.

## Protected branches

- [ ] Protect `main`. It is the only merge target in `docs/ci/pipeline-design.md`, and the workflow only runs for pull requests into `main`. Do not add other branches unless the design doc and the workflow's `branches:` list are updated first, because a protected branch the workflow never runs on would block merges forever.
- [ ] Confirm what is already set up, if anything. We do not know the current rules.

## Required status check

GitHub only offers a check for selection after it has run at least once, so open (or find) a real PR into `main` first.

- **Job to require:** the job `ci` in the workflow "PR CI". Its display name is **`quality`**. The name is short and fixed on purpose: it does not list the steps, so adding or removing a step never changes it.
- In the branch rule's status check search box, GitHub lists a check by its job name. The PR page shows it as "PR CI / quality". **Use the exact name that appears on a real PR check run**, and do not retype it from this page.
- **Do not rename the job casually.** The rule matches by name. If the job's `name:` changes in the workflow, the old required check never reports again, and every PR waits forever on a check that does not exist. If the name must change, change the workflow and the rule together, then confirm on a PR.
- The job runs all five automated stages as steps (install, lint, typecheck, test, build), so one required check covers all of them. There are no separate jobs to select.

Settings to enable on the `main` rule:

- [ ] **Require status checks to pass before merging**
- [ ] Select the check named above
- [ ] **Require branches to be up to date before merging** (recommended). This makes the last green run reflect the current `main`. The cost is that a PR has to be updated and re-run after other PRs merge, which is a small price for a small team.
- [ ] **Require a pull request before merging**, so nobody pushes straight to `main`. This is what the team notes already ask for as process (`docs/onboarding/team-orientation-notes.md`).

## What CI already enforces (automated)

When a PR targets `main`, a push to the PR re-runs these, in this order, and the first failure stops the job:

1. Clean dependency install (`npm ci`)
2. Lint (`npm run lint`)
3. Typecheck (`npm run typecheck`)
4. Tests (`npm run test`, 20 unit tests of plain functions)
5. Production build (`npm run build`)

A newer push cancels the older run for the same PR (concurrency group of workflow name plus PR number), so the PR page shows the result for the latest commit. A "cancelled" older run is not a failure.

The job needs no secrets and does not deploy.

## What humans still own (not optional)

Green means only that the five steps passed. It does not mean the change is right.

- [ ] At least one human review and approval before merge. Consider the "require approvals" setting.
- [ ] Product intent, UX and design judgment.
- [ ] Security-sensitive changes: sign-in, sessions, Row Level Security policies, data handling, anything touching keys.
- [ ] A look at the deployed Vercel preview when a change could behave differently once hosted. The earlier 404 incident passed its build.
- [ ] Secret and configuration review. CI does not read secrets, so it cannot catch a leaked or missing one.
- [ ] AI review comments, if the team uses them, are assistance only. A person stays accountable for the merge, and there is no AI auto-merge.
- [ ] The decision to merge, always.

## What not to require yet

- [ ] **Do not require any check other than the one above.** There are no optional or experimental jobs in `pr-ci.yml`. If one is added later, keep it out of the required list until it has proved stable.
- [ ] **Do not require `npm run typecheck:errors`.** It fails on purpose and would block every PR.
- [ ] **Do not require `npm audit`.** It reports 9 known vulnerabilities, and fixing them is a separate dependency decision.
- [ ] **Do not require Vercel's deployment check** until someone has confirmed it appears on PRs and behaves reliably. That is still unverified.
- [ ] **Do not require deploy or production jobs on pull requests.** None exist, and none should.
- [ ] **Do not add secrets to the PR workflow** to make a check pass.
- [ ] **Do not enable "Do not allow bypassing the above settings"** until the team agrees who may override a failing check in an emergency. This is a team policy choice, not a CI one.

## Things a maintainer may hit

- A PR from a fork may show "Approve and run workflows" before the first run, because GitHub holds workflows from first-time contributors for approval. It is a repository Actions setting, not a bug in the workflow.
- GitHub Actions must be enabled for the team repo.
- The workflow file has to be on the PR's branch (or already on `main`) for GitHub to run it. A PR that adds or changes the workflow runs the version from that PR.
- If CI shows red on a PR whose code is fine, run the same commands locally using `docs/ci/ci-scripts-notes.md` before blaming the workflow.

## Readiness sign-off

- [x] Workflow file path: `.github/workflows/pr-ci.yml`
- [x] Triggers: `pull_request` into `main`, types opened, synchronize and reopened
- [x] Concurrency: cancel in-progress runs for the same PR when new commits land
- [ ] The workflow has run on a real PR into `main` (not yet done as of 2026-12-08)
- [ ] Required check selected in the `main` branch rule
- [ ] Maintainer who can edit branch protection: ____________________
- [ ] Date verified against a real PR check run: ____________________

## Notes for the Sprint 6 handoff

Once the check is required, a red check blocks merging until a new commit turns it green. A green check means the automated gates passed. Product review, security review and the decision to merge stay with people.

## Enforcement record

This section was added after the existing checklist. The sections above stay in this file. They describe the rules we intended. This section records what GitHub actually saved. Branch protection is a GitHub website setting, not code. Writing this file does not turn a rule on. A rule that did not save is not enforced. Do not describe it as on.

- Date: 2026-12-10
- GitHub user who tried: info3330ib
- Repository protected: `info3330ib/PREIShare-org-repo`, the author's own fork. The team repository `EdTechForLearning/PREIShare-org-repo` was **not attempted**. It has no workflow on its `main` yet, and the author is not known to have admin rights there.
- Repository visibility seen on the repo page: public (GitHub's public API also says public)
- Could open Settings and change rules: yes, I am an admin of this fork
- Screen used: classic branch protection (Settings, Branches, Add branch protection rule)
- Branch name pattern: `main`
- Paid upgrade: No paid GitHub upgrade was purchased. No price, trial or disabled control was shown.

### Intended rules versus what saved

Approver and merger names are copied from `docs/ci/pr-approval-roles.md`: the human reviewer is Isaac B and the maintainer is Isaac B. That file gives no approval count, so the count of 1 is a default, because this gate needs at least one human approval. The AI assistant is not an approver.

- Require a pull request before merging. Wanted: yes. Result: **saved**. What I saw after refresh: the box is ticked and the rule is still listed after reloading the page.
- Human approvals before merge. Count: 1 (defaulted, see above). Approver role: human reviewer, Isaac B. Result: **saved**. What I saw after refresh: required approvals reads 1. GitHub's public API does not show this setting, so it rests on what I read on the Settings page. The AI assistant is not an approver.
- Required status check from the existing workflow `.github/workflows/pr-ci.yml`. Exact check name selected: `quality`. No new workflow was added. Result: **saved**. What I saw after refresh: `quality` is listed as required. GitHub's public API agrees: `main` is `protected: true`, with the required check `quality` from GitHub Actions.
- Require branches to be up to date before merging. This was only recommended in the checklist above. Result: **not attempted**. What I saw: the box is not ticked.
- Who may merge, from `docs/ci/pr-approval-roles.md`: Isaac B as maintainer. Did GitHub limit merge to those people? **No, not shown.** The page did not show a control for who may merge or push, so this limit is not enforced by GitHub.

### Gaps

- **Admins are not held to the rule.** GitHub's public API reports the required check at enforcement level `non_admins`, and "Do not allow bypassing the above settings" is off, as the checklist above advises. As owner of the fork, the author can merge a pull request or push to `main` even when the check is red or no approval exists. The rule stops other people. It does not stop the author.
- **The approval gate cannot be met by the author alone.** GitHub does not count an author's own approval (see "One person in three roles" in `docs/ci/pr-approval-roles.md`), and no second human is named. Until one is, a normal merge of the author's own pull request needs the admin bypass.
- **No second-human rule for privacy, sign-in or money.** The roles file asks for a second human on those changes. GitHub cannot enforce that by topic, and no second person is named. It stays a human rule.
- **Up to date before merging is off.** A green run could be out of date against `main`.
- **No limit on who may merge or push was shown.**
- **The team repository is unprotected by this work.** The rule exists only on the fork.
- **Not checked:** whether GitHub holds first-time contributors' workflow runs for approval, and whether the rule behaves as written when someone other than the author opens a pull request.

### What humans still do

People still follow `docs/ci/human-judgment-checklist.md` and `docs/ci/ai-review-orchestration.md` before merge, including where GitHub did not enforce a rule. A green `quality` check is evidence, not permission, and GitHub cannot see the privacy decision. The sample review in `docs/ci/sample-pr-review/critique-and-prompt-revision.md` is advice only and is not a required status check. `docs/ci/ai-review-overlay-brief.md` already says the AI does not approve, and that still holds. The AI assistant does not approve or merge. The existing `pr-ci` workflow, job `quality`, is the only automated check this record tried to require.
