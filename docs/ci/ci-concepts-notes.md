# CI concepts notes: PREIshare dashboard

**Date:** 2026-12-07
**Written for:** a teammate who has never used GitHub Actions.
**Built from:** `docs/ci/pr-pain-and-goals.md`. When a pain is mentioned ("Pain 3"), it points to the numbered list in that file. This file only explains ideas. It has no workflow code, because that comes in later steps.

## What continuous integration (CI) is

CI means a machine runs the same checks on every proposed change, so the team finds out fast whether the change broke the project. For PREIshare the proposed change is a pull request (a change waiting for review on GitHub), and the checks are the ones the repo already has: install the packages, typecheck (make sure the TypeScript types agree with each other), and build (turn the code into the app).

The point is that nobody has to remember to run them. That is the exact gap in Pain 1 and Pain 2: nothing runs when a PR opens, and the commands only get run if a person happens to think of it.

CI is not code review, and it doesn't decide anything. It just collects proof that a few mechanical things still work.

## What a pipeline (or workflow) is

A pipeline is an ordered recipe of automated steps. In GitHub it's called a "workflow", and it lives in a file in the repo, so the recipe is written down and gets reviewed like any other code. Something has to start it (the "trigger", like a PR being opened or updated), and a "runner" is the computer GitHub borrows to follow the recipe. The runner starts empty every time, with no leftovers from anyone's laptop.

For us the recipe is: get the code, install the packages exactly as the lockfile says (the file that fixes every package version), typecheck, then build, in that order. Lint (an automatic style check) and test steps are not part of it, because the repo has no lint or test tools yet (Pain 3). So the pipeline should say that plainly instead of pretending.

## Green check vs red X

Green means every required step finished without an error, so the project installed from scratch, typechecked and built. It's a good signal to start human review, and that's all it is. It doesn't say the design is right, the change is safe, or the app works once it's hosted (Pain 5: a build passed once while Vercel served a 404 on every route).

Red means at least one step failed, and the log shows which one. A red PR shouldn't merge until a person understands the failure and a new run comes back green.

One catch is that GitHub only stops a merge when the repo is set to require the check, and we haven't seen that setting (Pain 7). So until someone turns it on, "red means don't merge" is a team rule, not something GitHub enforces.

## Why every pull request

The pains are really about the gaps between people. If the checks only run on some laptops, the answer depends on who opened the PR (Pain 2), and laptops differ in leftover files and in Node version, which the repo doesn't write down (Pain 4). If the checks only run after merge, we find out about broken code once it has already been merged (added) into `main`, the shared default branch (Pain 7). And if nobody runs them automatically, a reviewer has to check out the branch just to learn whether it builds (Pain 6).

Running the same recipe on every PR, on a clean machine, gives everyone the same answer at the same moment. I think that "same answer for everyone" is the whole idea, and the rest is detail.

## Pain to CI idea map

The step's four shorthand pains line up with the numbered pains like this: forgotten checks are Pains 1 and 2, inconsistent machines are Pain 4, slow feedback is Pain 6, and merging without proof is Pains 1 and 7. Below is every pain, with an honest answer to "would an automatic run on every PR reduce it?"

| Pain (from `pr-pain-and-goals.md`) | Reduced by an automatic run on every PR? | CI idea, or what is left over |
| --- | --- | --- |
| 1. Nothing runs when a PR is opened | **Yes, directly** | A workflow that starts by itself when a PR is opened or updated |
| 2. The checks exist only as commands people must remember | **Yes** | The same commands run automatically, so skipping them by accident stops being possible |
| 3. No lint and no test check at all | **No, not yet** | CI can only run tools that exist. Choosing tools is a human decision first. Until then the pipeline covers install, typecheck and build, and says so |
| 4. The Node version is not written down | **Partly** | CI uses one version on every run, but someone has to pick it and write it in the repo first. Then laptops and CI can match |
| 5. Vercel's build is not a safety net | **Partly** | CI adds the typecheck on the PR. Vercel still builds and deploys, and a person still looks at the preview when hosting could change the result |
| 6. Reviewers run the basic checks by hand | **Yes** | The PR page shows green or red before a reviewer starts |
| 7. "Review before merge" is a habit, not a setting we have seen | **Only partly** | CI gives proof to look at, but blocking a merge needs a "required check" setting. That is a human and admin decision |
| 8. A generated file adds noise to PRs | **Not by itself** | CI does not remove it. Whether a check should notice it is a later decision |

The gaps (Pains 3, 4, 7 and 8) matter, because they show where automation stops and a human has to decide.

## Non-examples ("CI washing")

"CI washing" is my label for setups that look like CI but don't do the job. A quick test: does it run by itself, on a clean shared machine, on every pull request, and does a failure show up red where the whole team can see it? If any answer is no, it isn't CI.

| Non-example | Why it is not CI |
| --- | --- |
| Only running `npm run build` on my own laptop | The result is personal. It isn't automatic or shared, and nobody else can see it (Pains 1 and 2) |
| Counting Vercel's build as the whole PR check | It is a real cloud build, but only one step of the checklist. It doesn't typecheck, we haven't seen it listed as a PR check, and a passing build once hid a 404 (Pain 5). On its own it isn't the shared checklist |
| Running the checks only after merge | The feedback comes after the broken code is already on `main` (Pain 7) |
| A workflow file that never starts when a pull request opens | The recipe exists, but nothing runs it when a change is proposed (Pain 1) |
| Merging because an AI comment said "looks fine" | An AI comment isn't a pass or fail result from the real steps. It can help a person, but it can't stand in for a red X |
| A "lint" or "test" step with nothing behind it, or one that ignores errors so it always shows green | A check that can't fail proves nothing, and the repo has no lint or test tools (Pain 3) |
| Making `npm run typecheck:errors` a required check | It is built to fail, so every PR would be red for no reason, and people would learn to ignore red (`pr-pain-and-goals.md`, "Automated CI goals") |

## What I will look for in any workflow an agent drafts

I want it to start by itself on pull requests, run install, typecheck and build in that order, and turn the PR red when any step fails instead of hiding the error. It should use no secrets, skip `typecheck:errors`, make no claim about lint or tests, state one Node version, and never deploy. The merge decision stays with a person. If a draft matches one of the non-examples above, it gets rejected.

## Open questions for the inventory and design steps

Four things are still open. Someone has to pick which Node version to write down. Someone with admin access has to look at whether the team repo requires checks before merging. We need to find out whether Vercel's builds show up on a PR. And the team has to decide whether to add lint and test tools, which needs sign-off because they are new libraries. The question about which scripts exist is already answered: the repo is npm only, and it has `typecheck` and `build` but no `lint` or `test`.
