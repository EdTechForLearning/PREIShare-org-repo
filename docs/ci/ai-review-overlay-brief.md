# PREIshare review overlay brief

**Date:** 2026-12-10
**Written for:** a classmate who has not used GitHub much. It names what this topic will add on top of the CI check from topic 1. It does not build any of those pieces yet.

## Words we will use

- **Pull request:** a proposal to change the shared project on GitHub, which waits for people to look at it and is not part of the main copy until a person accepts it.
- **CI check:** the automatic run GitHub Actions does on every pull request. It installs the dependencies, then runs lint, typecheck, test and build. A green check means those commands passed. That is evidence, not permission.
- **Merge:** the moment a person accepts the proposal so that its change becomes part of the default branch, the main shared copy, which is called `main` in this repository.
- **Review comment:** a note left on a pull request that says what the writer noticed or wants to ask. It is not an approval and not a merge, so the proposal is exactly as unaccepted afterward as before.

The difference in one breath: a review comment says something about the proposal, a merge changes the main copy, and only a person may do the second one.

## What topic 1 already finished

Topic 1 is done and working in the repository. The CI check is built, committed and run on a fresh copy of the code with every command passing. It has not yet been seen running on a real pull request on GitHub, and this brief does not treat that as missing work to start over.

- **Existing workflow (do not create another):** `.github/workflows/pr-ci.yml`, a job named `quality` that runs on pull requests into `main`.
- **What that check already runs:** install (`npm ci`), lint, typecheck, test and build, in that order, with no secrets.
- **Branch-protection notes already written:** `docs/ci/branch-protection-checklist.md`, which tells an admin how to require the check. It has not been confirmed that anyone turned the rules on.
- **Prompt pack already drafted:** `docs/ci/ai-pr-review-prompts.md`, with three prompts. This topic refines that same file later and does not invent a new name for it.
- **Verification log already written:** `docs/ci/e2e-verification-log.md`, which records what was actually run and what was not.
- **Stakeholder handoff already written:** `docs/ci/stakeholder-handoff.md`, which a later step will extend.
- **Hosting:** the existing Vercel site and its Production URL stay as they are. No new hosting project is created.

## What this topic adds

These five pieces are only named here. Later steps write them.

1. Who may approve a pull request, and who may merge it.
2. A constrained system instruction, meaning the standing rules given to an AI before any task, with a required output shape, edited later inside `docs/ci/ai-pr-review-prompts.md`.
3. A human-judgment checklist for the things a green check cannot decide.
4. A practice review on a sample pull request.
5. An honest record of which branch-protection rules the GitHub plan actually saved, written from what GitHub shows and not from what we hoped for.

## What this topic will not rebuild

- No second workflow file. The one in `.github/workflows/pr-ci.yml` stays untouched.
- No second CI design and no second dashboard inventory. The pipeline design and the project inventory already exist.
- No second prompt-pack filename. There is one pack, and it is refined in place.
- No new hosting project.
- No claim that a green CI check is permission to merge.

## Risks a green check cannot decide

The CI check only proves that commands passed. Today it runs 20 small tests of plain functions, so a change can pass every command and still do harm in these four areas.

- **Sign-in:** this is about who is allowed to be logged in and which pages and data a signed-in person can reach, and a passing test cannot decide it because no test checks whether a change quietly lets a signed-out visitor in or lets one sponsor into another's account.
- **Money:** this is about charges, payments and any record of money, and a passing test cannot decide whether a change moves, shows or stores an amount in a way people could rely on or be hurt by.
- **Privacy:** this is about member information, such as an email address, staying with only the people who should see it, and a change can pass every test and still leak an email in a page, a log or a search result.
- **Product intent:** this is about whether the change still matches what PREIshare is for, and only a person who understands the product can tell whether a working change is the right one.

## Who is allowed to decide

- The AI may suggest findings in a review comment.
- The AI may not approve a pull request.
- The AI may not merge a pull request.
- A person approves. A person merges. Who exactly counts as that person is one of the things a later step writes down.

## How we will direct the agent

We work in one cycle for this step: we plan what the brief must say and which files the agent may only read, the agent drafts one file, and we critique that draft against our checklist and send at most one refinement. Only `docs/ci/ai-review-overlay-brief.md` is saved from this step, and the workflow and every other file stay exactly as they were.
