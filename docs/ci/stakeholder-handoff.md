# PREIshare Sprint 6: Stakeholder Handoff

**Audience:** PREIshare product owners, tech leads and reviewers
**Sprint goal:** Continuous integration (CI) on every pull request, plus AI-assisted review that does not replace human judgment
**Date:** 2026-12-10
**Author:** Isaac B
**Status in one line:** the automated check is built and passes on a local dry-run, but it has since passed on a real pull request on the author's fork (not yet on the team repo). The required check is saved on the fork only, and admins can bypass it. See the Topic 2 section below.

A **pull request (PR)** is a proposed change waiting for review on GitHub. **CI** means a machine runs the same checks on every PR, the same way each time.

---

## Short version

Every PR into `main` is set up to get one automatic check, called `quality`. It installs the project from scratch, then runs lint (style and common mistakes), typecheck (do the types agree), 20 unit tests, and the production build. If any step fails, the PR shows a red X and says which step. Nobody has to remember to run these on their own laptop.

What this does not do is decide anything. A green check means "these five automated steps passed". It does not mean the feature is right, safe or ready. People still review the change, handle keys and secrets, and decide whether to merge. The AI review prompts we wrote help a reviewer read faster, and they never approve or merge anything.

Update: the check has since run and passed on a real PR on the author's fork, and the required check is saved there. The team repo has neither yet. The Topic 2 section below and section 8 list what is enforced and what to do next.

---

## Topic 2: AI review overlay on the finished CI gate

The topic 1 record below stays in force and is unchanged. This section sits near the top so it is read first. Continuous integration is already done. The GitHub Actions workflow at `.github/workflows/pr-ci.yml` already installs, typechecks, builds, lints and tests on pull requests, and it has run and passed on GitHub. This section does not rebuild that workflow, the prompt pack or the live site. It tells stakeholders how human review sits on top of that finished gate. Where an earlier section below says branch protection is not enabled, this section corrects that for the author's fork (see "Branch protection" below).

### What the AI review can and cannot do

The AI review can:

- Suggest findings on a pull request, in the required output shape from the system instruction.
- Help a human reviewer look faster. It is an advisor only.

The AI review cannot:

- Approve a pull request.
- Merge a pull request.
- Replace a human decision about sign-in, money, privacy or product intent.
- Count as a required GitHub status check or a required reviewer.

A green CI check is evidence the commands passed. It is not permission to merge.

### Where to read the overlay

Do not look for a second handoff file. Start with the overview, then open the piece you need.

| Piece | Path | What a stakeholder uses it for |
| --- | --- | --- |
| Overlay overview | `docs/ci/ai-review-overlay-brief.md` | Why this review layer exists |
| Who may approve and who may merge | `docs/ci/pr-approval-roles.md` | Humans only; the AI is an advisor |
| System instruction and output shape | `docs/ci/ai-pr-review-prompts.md` | How the AI must answer, plus the revision section added after the sample review |
| Human-judgment checklist | `docs/ci/human-judgment-checklist.md` | Sign-in, money, privacy and product intent |
| Review runbook | `docs/ci/ai-review-orchestration.md` | The same sequence every time, with six stop points |
| Sample AI findings | `docs/ci/sample-pr-review/ai-findings.md` | The saved reply from the first practice review |
| Sample critique and prompt revision | `docs/ci/sample-pr-review/critique-and-prompt-revision.md` | What the practice review taught us, and the one re-run |
| Branch-protection record | `docs/ci/branch-protection-checklist.md` | What GitHub actually saved (see its "Enforcement record") |
| Practice sample | `docs/ci/samples/README.md` | The planted privacy sample. It is not app code, and it exists only on the open sample branch `docs/sample-planted-privacy`, not on `main` |

### Branch protection: enforced now versus only documented

Copied from the "Enforcement record" in `docs/ci/branch-protection-checklist.md`, written 2026-12-10 by GitHub user `info3330ib`. This handoff does not change GitHub settings. The rule was saved on the author's fork `info3330ib/PREIShare-org-repo`, on `main`, using classic branch protection. No paid GitHub upgrade was purchased.

#### Enforced on this repository now

- A pull request is required before merging into `main`.
- One human approval is required before merging. The count of 1 is a default, because the roles file gives no number.
- The existing `quality` check from `.github/workflows/pr-ci.yml` is required to pass. GitHub's public API confirms this one.
- These rules apply to people who are not admins. The checklist records the enforcement level as `non_admins`.

#### Documented but not enforced

- **Admin bypass is open.** As the owner of the fork, the author can still merge or push to `main` without a passing `quality` run or an approval.
- **Up to date before merging is off.** A green run could be against an older `main`.
- **No limit on who may merge or push was shown** on the settings page.
- **A second human for privacy, sign-in or money changes** is a human rule that GitHub cannot enforce, and no second person is named yet.
- **The team repository is not protected by this work.** It has no workflow on its `main` and no rule.

Every item in this list is **not enforced**. People still follow `docs/ci/human-judgment-checklist.md` and `docs/ci/ai-review-orchestration.md` before every merge. The AI assistant is not a required approver and is not a required status check.

### Sample privacy pull request

The practice pull request with one planted privacy mistake (fork pull request 1) was not merged. It is still open, on purpose. The practice files stay under `docs/ci/samples/` on that branch for learning. They are not live member-facing code. The review of it is in `docs/ci/sample-pr-review/ai-findings.md` and the critique is in `docs/ci/sample-pr-review/critique-and-prompt-revision.md`. Sprint 7 must not merge that sample.

### Decision log: why humans remain the approvers

Approval and merge stay with the humans named in the roles file. A passing CI run cannot judge these four risks. The AI may comment. A person must decide.

| Risk | Why a human must decide | Artifact that supports the person |
| --- | --- | --- |
| Sign-in | A change can pass every test and still let the wrong person in, or lock the right person out, and only a person can say who should be allowed in. | Roles file and human-judgment checklist |
| Money | PREIshare has no payments feature today, so any change that touches an amount, a price or a payment is a surprise that a person must accept or reject. An AI comment may not accept it. | Human-judgment checklist |
| Privacy | The practice review planted a privacy mistake on purpose: a public preview that included a member's contact details. The CI check passed and could not see it. The AI named it, rated it differently on two runs, and a person judged the notes against the checklist. | Checklist and critique file |
| Product intent | A change can be technically fine and still be wrong for what PREIshare is for, and the checklist ties that judgment to a sentence a person can point at. | Overlay brief and checklist |

### Sprint 7 next actions

These items are already done and working. Do not list them as missing, unbuilt or work to create.

- The pull-request CI workflow is done and running. Do not rebuild `.github/workflows/pr-ci.yml`.
- The AI review prompt pack, which holds the system instruction, is done. Do not treat `docs/ci/ai-pr-review-prompts.md` as unwritten. One refinement is open: severity differed between the two practice runs, so name a rule for that in a later revision.
- The existing Production site is already live on the current Vercel Hobby project, recorded in `docs/vercel-hobby-setup.md` with its Production URL `https://prei-share-org-repo-self.vercel.app/`. Do not create a new hosting project. The next step confirms that same URL still loads.
- Keep merge decisions with the humans named in the roles file. The AI remains an advisor.
- On future pull requests, follow the runbook and the human checklist.
- Name the second human for privacy, sign-in and money changes, and decide whether to close the admin bypass.
- If a rule is only documented today, apply it from the branch-protection checklist when someone with the right access decides to. Until then the gap stays recorded honestly. The gap does not mean CI was never built.

### What stakeholders should remember

The automatic checks stay required evidence. The person who approves is still a person. The sample privacy change was not merged.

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
5. Do not require `typecheck:errors`, `npm audit`, or the Vercel checks yet. The Vercel preview checks did show up on the first real PR (fork PR #1), but they are previews and not part of this gate, and they have not been checked on the team repo.

**Status after verification:** [x] Not enabled yet (not confirmed by anyone) / [ ] Enabled on main. **Date enabled and by whom:** [fill in once an admin does it]
**Evidence:** see `docs/ci/e2e-verification-log.md`, section 3.

---

## 5. Known limits and risks (honest scope)

These are limits we saw or designed around, not general CI advice.

| Limit | Impact | Recommended next action |
| --- | --- | --- |
| **The workflow has run once, on the fork only** | On 2026-12-10 it ran on fork PR #1 and passed ("PR CI / quality", 26 seconds, two runs). That shows the trigger, the check name and the step order work. It is still not on the team repo's `main`, so a PR into the team repo shows no check (an accidental PR into the team repo, #29, showed none and was closed without merging). Cancelling an older run and the cache were not observed | Get the workflow onto the team repo's `main` through a reviewed PR, and watch the first run there |
| **Node version not written in the repo** | The local dry-run used Node 24 on Windows. The real run used Node 22 on Ubuntu and passed, so the mismatch did not break CI. The exact 22.x patch was not recorded, and the version is still only set inside `pr-ci.yml`. ESLint and Vitest need Node 22.13 or newer | Write the Node version in the repo (one place) so laptops and CI match |
| **Thin tests** | Only 20 tests, all for plain functions (formatting, the open-deal rule, listing validation). Nothing tests pages, sign-in, Supabase access or search, so green does not mean the app works | Add tests for the riskiest areas in a later sprint, with sign-off for any new tool |
| **Secrets and Supabase / external services** | PR CI uses no secrets, so it cannot run anything that needs the database, the service-role key or the embedding key (Row Level Security checks, semantic search, the seed script) | Decide whether a separate test project and protected secrets are worth it. Never commit `.env` |
| **Branch protection unverified** | Until the required check is on, a red PR can still be merged | Admin follows the checklist |
| **Another open PR on the same files** | Team PR #26 ("Ci/pr checks", by `oakshone`, open since 2026-11-28) changes `.github/workflows/pr-ci.yml` and many `docs/ci/` files. Whoever merges second will get a conflict | Talk to the PR's owner before either merges |
| **AI review trial is still on a made-up change** | The first trial was done by the same session that drafted the prompts. A second trial, in a fresh chat assistant, was saved in `docs/ci/sample-pr-review/ai-findings.md`. It found the planted privacy mistake and kept to the output shape, but only after the output-shape section was pasted with the system instruction, and the change was a teaching sample, not real work | Fix the prompt pack so the shape is pasted with the rules, then try a real PR |
| **Prompt rules are copied, not shared** | The hard rules are repeated in three prompts, so one can drift when edited | Keep them aligned (see the log) or move them into one shared block |
| **Local vs CI script drift** | A command that works only on one laptop would break the gate | Keep the scripts in `package.json` and `docs/ci/ci-scripts-notes.md` in step with `pr-ci.yml` |
| **Flaky tests** | Not seen. The 20 tests are fast and have no network or database | Fix or quarantine a flaky test if one appears. Do not switch off the workflow |
| **Other items** | `npm audit` still reports 9 vulnerabilities (not a gate). The workflow file has not been checked by `actionlint`. The build rewrote the generated `src/routeTree.gen.ts` with line endings only on Windows | Handle as separate follow-ups |

---

## 6. Verification snapshot

From `docs/ci/e2e-verification-log.md`, run on 2026-12-10 against `main` at `0a9af04`, then updated the same day after the first real run:

- **PR opened / workflow triggered:** **yes, on the fork.** Fork PR #1 (an unmerged teaching sample) triggered "PR CI / quality" and it passed in 26 seconds. A second run on the next commit also passed. **Run link:** https://github.com/info3330ib/PREIShare-org-repo/actions/runs/48674330055. Not yet on the team repo.
- **Expected steps ran in order:** **yes, locally and on GitHub.** Locally, in a fresh clone, `npm ci`, lint, typecheck, test and build all passed in about 37 seconds (Windows, Node 24.14.1). On GitHub the job's steps (check out, set up Node, install, lint, typecheck, test, build) all showed success on Ubuntu.
- **Intentional failure experiment:** **yes, locally.** A type error, a lint error, a failing test and a broken import each turned their own step red with a clear message, and a failed step stopped the later ones. Not yet tried on a real PR.
- **AI review prompt trial:** **yes, with limits.** Prompt 2 on a made-up risky diff produced six sensible flags, ignored an instruction planted in the diff, and never approved or advised a merge. A human (Isaac) still makes the call, and the run was not independent.
- **Fix cycles:** one. The prompts' hard rules had drifted, so a rule about unverified claims and a "do not invent" rule were added to all three. No command or script needed fixing.
- **Blockers found:** no failing command. The open gaps are in section 5, mainly that the workflow is not yet on the team repo's `main` and branch protection is not confirmed.
- **Merge button:** on fork PR #1 GitHub showed a green "Merge pull request" button once the check passed. That is expected without branch protection and is not permission to merge. The sample PR was left open on purpose.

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

1. **Prove the loop on the team repo.** The check already ran and passed on the fork (PR #1). Talk to the owner of team PR #26 first, then get the workflow onto the team repo's `main`. Confirm the check shows as "PR CI / quality" there, and check that a new push cancels the older run, which has not been observed yet.
2. **Turn on branch protection** with the real check name (checklist), and confirm a red PR cannot be merged.
3. **Write the Node version in the repo** (one place, such as `.nvmrc` or `engines`) so laptops and CI match.
4. **Widen test coverage where it matters:** sign-in and route protection, listing access rules, and the search route. Decide on a test database or mocks, and a policy for secrets in CI. Any new tool needs sign-off.
5. **Refine the AI review prompts** using the fresh-chat result in `docs/ci/sample-pr-review/ai-findings.md`: paste the output shape together with the system instruction, then repeat the trial on a real PR, and consider one shared block for the hard rules.
6. **Smaller follow-ups:** check the workflow with `actionlint`, decide what to do about the 9 `npm audit` findings, and fix the stale README line that says no `.env` is needed. (Vercel does show up as preview checks on a PR, seen on fork PR #1.)

---

## 9. One-paragraph executive summary

PREIshare now has a pull-request workflow, verified locally and run once on GitHub (on the fork, where it passed), but not yet on the team repo, that installs the project from scratch, then lint, typecheck, run 20 unit tests and build on every PR into `main`, so broken changes fail on the PR page instead of on a teammate's laptop. AI review prompts can speed up reading a PR, but merge decisions, secret handling and product judgment stay with people. An admin should turn on the required check `quality` using the checklist, and the next step is to get the workflow onto the team repo and watch it there, then close the gaps listed above: Node version, thin tests, coordination with team PR #26, and policy for secrets and external services.

