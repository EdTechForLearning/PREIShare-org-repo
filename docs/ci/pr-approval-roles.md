# PREIshare pull request approval roles

**Date:** 2026-12-10
**Written for:** a new teammate or a mentor, including beginners.

This file says who may do each job on a PREIshare pull request. It follows `docs/ci/ai-review-overlay-brief.md`. It does not start a new project. It does not edit `.github/workflows/pr-ci.yml`. It does not rewrite the review prompt pack in `docs/ci/ai-pr-review-prompts.md`.

A pull request is a proposal to change the shared project. The shared branch is the line of the project everyone treats as current. In this repository it is `main`, the default branch.

## Two words, defined before the rules

**Approve** means a human has read the proposal and accepts it. Approve is a review decision that a person makes. It does not put the change into the shared project by itself.

**Merge** means a human combines the accepted proposal into the shared branch, so the change becomes part of PREIshare for everyone who uses it.

Approve is not merge. A green `pr-ci` check is not an approval, and it is not a merge.

## The four roles

Isaac B (GitHub name `info3330ib`) was named for the author, the human reviewer and the maintainer on 2026-12-10. The same wording is used in every row, so a reader can see who answers.

| Role | Who | May do | Must not do |
| --- | --- | --- | --- |
| Author | Isaac B | Open the pull request and update it after feedback | Be the only human who approves, or merge alone, when the change touches privacy, sign-in or money (see "One person in three roles") |
| Human reviewer | Isaac B | Read the change, comment, approve, or request changes | Hand the approve decision to the AI assistant |
| Maintainer | Isaac B | Merge only after the human approval and a green `pr-ci` check | Merge because an AI comment said the change looks fine |
| AI assistant | A chat assistant used as an advisor | Comment with suggested notes for the human reviewer | Approve, request changes as if it were a GitHub reviewer, or merge |

## One person in three roles

On this class project one person holds the author, reviewer and maintainer jobs. That is allowed only because this section says so in plain words. Two things follow from it.

- **GitHub does not count an author's own approval.** The Approve button is not available on your own pull request, and a required approval cannot be met by its author. While Isaac B is also the author, his approval is recorded as a written note on the pull request, for example the filled-in human-judgment checklist, and not as a GitHub Approve. Required-approval settings cannot be satisfied this way. They need a second human.
- **Privacy, sign-in and money changes need a second human.** If a change touches privacy, sign-in or money, the author must not be the only human who approves it and must not merge it alone. That second person has not been named yet, so until they are, Isaac B does not merge a change in those areas.

Who the second person is, and whether Isaac B holds merge rights on the repository being protected (a fork he owns, or the team repository `EdTechForLearning/PREIShare-org-repo`), is not confirmed in this repo. Decide it and update this file.

## What the AI assistant may and must not do

The AI assistant may comment. A comment is a note. A note is not a decision.

The AI assistant must not approve.

The AI assistant must not request changes as if it were a GitHub reviewer.

The AI assistant must not merge.

Request changes is an official GitHub review outcome that sends the proposal back to the author. Only the human reviewer may do that. An AI comment saying the change looks fine, or looks low-risk, is not an approval, and a small change is not an exception. A one-line change that prints a member's email where others can see it is small, and it is still not acceptable.

## Merge paths

Every allowed path ends with the named maintainer merging. The AI assistant is never the last actor. If the change touches privacy, sign-in or money, add the second human's approval before the merge step in every path.

1. Isaac B opens the pull request. The existing `pr-ci` check runs and passes. Isaac B, as human reviewer, reads the change and records an approval. Isaac B, as maintainer, merges.
2. The `pr-ci` check fails. Isaac B, as author, fixes the proposal. The check passes. Isaac B, as human reviewer, records an approval. Isaac B, as maintainer, merges.
3. Isaac B, as human reviewer, requests changes. Isaac B, as author, updates the proposal. The check passes. Isaac B, as human reviewer, records an approval. Isaac B, as maintainer, merges.

**Forbidden path, not allowed:** the AI assistant comments that the change looks fine, and the proposal is merged with no named human approval.

## Aligned with branch protection, not applied yet

This map agrees with `docs/ci/branch-protection-checklist.md`, which names the required check `quality` (the job in `pr-ci.yml`). The two intended gates, stated here in plain words:

- The `pr-ci` check, the job `quality`, should be required to pass before merge.
- A human approval should be required before merge.

This document does not change GitHub settings. It does not turn branch protection on or off, and it does not edit `.github/workflows/pr-ci.yml`. We have not confirmed that either gate is switched on. A later step records what the repository plan actually enforced.

## Accountability

If a bad change is merged, the person who answers is Isaac B, as maintainer, together with whoever approved it. The AI assistant does not answer for the merge.
