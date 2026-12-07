# PREIshare PR pain points and Sprint 6 CI goals

**Date:** 2026-12-06
**Audience:** teammates and a mentor, including beginners. Later Sprint 6 steps use this file as the shared source of truth.
**Status:** goals only. It has no workflow file, no secrets and no deploy steps. Each fact about the repo below was checked on 2026-12-06 (see the last section).

## Client need

PREIshare's dashboard team builds with TypeScript, TanStack Start, React and Supabase. They need every pull request to get the same automatic check run, so a change that breaks the project is visible on the PR page before anyone merges it.

Two plain definitions. A **pull request (PR)** is a proposed change waiting for review on GitHub. **CI** (continuous integration) means a machine runs the same checks on every PR, the same way each time.

**In one sentence:** today nothing runs in the cloud when a PR opens, so whether the change installs, typechecks and builds depends on the author remembering to check; those steps should run by themselves on every PR.

**What automation can and cannot prove.** It can prove the project installs from a clean start, typechecks and builds. It cannot tell whether the design is right, whether a change is safe, or whether it should merge. Right now it also cannot check code style or behavior, because the repo has no lint or test tools (see below).

## Current PR pain points

1. **Nothing runs when a PR is opened.** The repo has no `.github/` folder and no workflow file, so GitHub runs no checks on a PR.
2. **The checks exist, but only as commands people must remember.** `npm run typecheck` and `npm run build` both work, and nothing makes anyone run them before opening a PR. A PR can arrive without either one having been run.
3. **There is no lint check and no test check at all.** `package.json` has no lint or test script, and the repo has no ESLint, Prettier or test tool and no config for them. Style problems and behavior bugs reach review unchecked, and even a perfect CI today could only prove install, typecheck and build.
4. **The Node version is not written down.** There is no `engines` field and no `.nvmrc`, so a teammate's laptop and a cloud machine could use different Node versions. (Package versions are fixed by `package-lock.json`, so that part is safe.)
5. **The only cloud build today is Vercel's, and it is not a safety net.** `docs/vercel-hobby-setup.md` says production deploys from `main` and preview deploys exist. Vercel builds the app, but it does not run the typecheck, and the repo does not show it as a PR check. A green build also does not prove the app works: that document records a build that passed while Vercel served a 404 on every route, until a missing plugin was added.
6. **Reviewers have to run the basic checks by hand.** With no automatic run, the only way to know a PR builds is to check out the branch and try it. That uses review time that should go to design and risk.
7. **"Review before merge" is a habit, not a setting we have seen.** The team notes say the default branch is "protected by process even when tools allow edits" (`docs/onboarding/team-orientation-notes.md`). We could not read GitHub's branch rules for the team repo, so we do not know whether GitHub itself blocks a merge.
8. **A generated file adds noise to PRs.** `src/routeTree.gen.ts` is committed and is rewritten by `npm run dev` and `npm run build`. In a clean Windows clone the build marked it as modified even though only line endings had changed. A reviewer has to recognize that as harmless.

## Automated CI goals

On every PR, a machine should do these, in this order, starting from a clean checkout and **using no secrets**:

1. **Install** exactly what the lockfile says, with `npm ci`. (Checked: 10 seconds in a clean clone.)
2. **Typecheck** with `npm run typecheck`, which runs `tsc --noEmit`. (Checked: 5 seconds, passes.)
3. **Build** with `npm run build`. (Checked: 7 seconds, passes, and needs no environment variables.)
4. **Use one Node version** that is written down in the repo, so laptops and CI match. Which version is chosen in a later step.
5. **Fail clearly.** When a step fails, the PR shows which step failed and the error text.

**Things that are deliberately not gates**
- **`npm run typecheck:errors` must not be a required check.** It exists to prove the types reject bad data, so it is built to fail (it exits with an error on purpose). Wiring it into CI would turn every PR red.
- **Lint and tests cannot run yet,** because no scripts or tools exist. The goal for now is to say that plainly in the check and the handoff, not to pretend a lint or test step exists. Adding tools is a later decision (see the human section).
- **`npm audit` is not a gate.** It currently reports 9 vulnerabilities (1 critical, 6 high, 2 moderate). Fixing them means dependency upgrades, which are a separate decision.

## Human review stays in charge

- Approve the PR or request changes.
- Judge product and UX risk, security-sensitive logic (sign-in, Row Level Security policies) and data handling.
- **Decide whether to merge, even when CI is green.** Green only means "installs, typechecks and builds".
- **Decide whether the check is required before merging.** That is a repository setting an admin changes on GitHub. A workflow file alone cannot block a merge.
- Look at the deployed preview when a change could behave differently once hosted. The 404 incident in the Vercel notes passed its build.
- Decide whether to add lint and tests, and which tools. New libraries need explicit human sign-off (`AGENTS.md`).
- Use AI review prompts only as assistance. A person stays accountable for the merge decision. There is no AI auto-merge.
- Keep secrets and production access outside this PR automation. The install, typecheck and build steps do not need any.

## Out of scope for this sprint

- Deploying to production from the PR workflow, or changing the Vercel setup.
- Automatic merging of any kind, including AI-driven merging.
- Putting real keys or secrets into CI.
- Choosing or installing lint or test tools, or writing tests.
- Fixing the `npm audit` findings or upgrading dependencies.
- Deep performance or load testing.
- New app features unrelated to CI quality.
- Writing the GitHub Actions workflow itself. That is the next step. This file only sets the goals it must meet.

## Success signals

Each of these can be checked on a real PR:

1. Opening a PR, or pushing a new commit to it, starts **one** workflow run that appears in the PR's checks area. Nobody starts it by hand.
2. The run starts from a clean checkout: its log shows `npm ci` installing packages, with nothing carried over from a laptop.
3. Steps run in the order install, typecheck, build.
4. **Typecheck test:** a PR with a deliberate type error shows the typecheck step failed, with the file and line in the log. Fixing it turns the check green.
5. **Build test:** a PR that breaks the build (for example, importing a file that does not exist) fails the build step.
6. A reviewer can tell from the PR page alone whether install, typecheck and build passed, without checking out the branch.
7. A known-good PR is green and is **not** made red by `typecheck:errors`.
8. The run log shows which Node version was used, and it matches the version written in the repo.
9. A known-good PR finishes in a few minutes. (A target, not yet measured in the cloud. The three steps took about 22 seconds in a clean local clone.)
10. A short handoff states what is automated and what stays human-owned.

## Facts checked against the repo (2026-12-06)

This section is an extra, added so later steps do not have to re-check.

| Fact | How it was checked |
| --- | --- |
| No `.github/` folder, no other CI config | Looked for `.github`, `.gitlab-ci.yml`, `vercel.json`, `netlify.toml` |
| Scripts are `dev`, `generate-routes`, `build`, `preview`, `typecheck`, `typecheck:errors`. No `lint`, no `test` | Read `package.json` |
| No ESLint, Prettier, Vitest, Jest or Playwright, and no config files for them | Read `package.json` dependencies and searched for config files |
| `package-lock.json` is the only lockfile. No `engines` field, no `.nvmrc` | Searched the repo root |
| A clean clone passes `npm ci` (10 s), `npm run typecheck` (5 s) and `npm run build` (7 s) **with no `.env.local` and no environment variables** | Cloned the repo to an empty folder and ran the three commands (Node 24.14.1, npm 11.12.1, Windows) |
| `npm run typecheck:errors` exits with an error on purpose | Ran it in the clean clone (exit 2) and read `tsconfig.errors.json` |
| `npm audit` reports 9 vulnerabilities (1 critical, 6 high, 2 moderate) | Ran it in the clean clone |
| The build leaves `src/routeTree.gen.ts` marked modified, but only line endings differ | `git diff` ignoring whitespace showed no change |
| Production deploys from `main`, and preview deploys exist | `docs/vercel-hobby-setup.md` |

**Not verified, so do not rely on it**
- Whether the team repo's `main` branch has branch protection or required checks. GitHub's public API was rate-limited, and the real rules need admin access.
- Whether Vercel's preview builds show up as checks on a PR.
- That the same three commands pass on a Linux GitHub runner. The clean-clone test ran on Windows. The route-tree line-ending note may not appear on Linux.
