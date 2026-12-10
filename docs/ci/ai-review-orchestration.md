# PREIshare review orchestration runbook

**Date:** 2026-12-10
**Written for:** a reviewer who has not used GitHub much.

This runbook is the repeatable sequence for reviewing a PREIshare pull request. A pull request (PR) is a proposal to change the shared project. A human starts any AI review in a chat assistant. The AI is an advisor only. It may suggest findings. It may not approve or merge.

## What this file is not

- This topic does not add a new GitHub Action.
- This topic does not edit `.github/workflows/pr-ci.yml`.
- This file does not replace `docs/ci/human-judgment-checklist.md`.
- A green check or a red check never replaces the checklist or a human approval.
- Do not change branch-protection settings from this file. A later step records what the repository plan can enforce.

## Pieces this sequence uses

These pieces already exist. Point to them. Do not rewrite them here.

- CI workflow: `.github/workflows/pr-ci.yml` already runs install, lint, typecheck, test and build on pull requests into `main`. Do not edit it. Do not add another workflow file.
- Overlay brief: `docs/ci/ai-review-overlay-brief.md` says why this review overlay exists.
- Role map: `docs/ci/pr-approval-roles.md` says who may approve and who may merge.
- System instruction: `docs/ci/ai-pr-review-prompts.md` holds the standing rules and the required output shape for the chat assistant.
- Human checklist: `docs/ci/human-judgment-checklist.md` covers sign-in, money, privacy and product intent. A human walks this list.

## Who may act

Copied from `docs/ci/pr-approval-roles.md`. On this project one person holds the author, reviewer and maintainer jobs, and the role map says so on purpose.

- People who may approve: Isaac B, as human reviewer. GitHub does not count an author's own approval, so while Isaac B is also the author, the approval is recorded as a written note on the pull request, such as the filled-in checklist. A change that touches privacy, sign-in or money also needs a second human's approval. That second person has not been named, so until they are, those changes are not merged.
- People who may merge: Isaac B, as maintainer, only after the human approval above and a green `pr-ci` check. The same person may both approve and merge here, because the role map says so.
- AI assistant: advisor only. It may suggest findings. It may not approve. It may not merge. It may not start the review by itself.

## Where to click

1. Sign in to GitHub in your browser.
2. Open this repository.
3. Click **Pull requests** in the top bar of the repository.
4. Click the title of the pull request you are reviewing. That opens the proposal.
5. To see whether the automatic check ran, click the **Actions** tab in that same top bar, and open the run for this pull request. That run is the existing check from `.github/workflows/pr-ci.yml`. The workflow is listed as "PR CI", and its job is `quality`. Do not rename it, and do not add a workflow if you cannot find it. You can also see the same result near the bottom of the pull request's Conversation tab. The Actions tab is the full history of runs.
6. If no run appears for this pull request, stop. That is not a pass. It may mean the pull request does not target `main`, or the check has not started.

## Never paste these into a chat assistant

- Secrets: passwords, API keys, tokens, Supabase keys, and the contents of a `.env` or `.env.local` file.
- Real member data: real names, email addresses, phone numbers, addresses or payment details.
- Share only the proposed change, called the diff (the lines added or removed), and made-up examples. If you need an example email, use a fake one such as member@example.com.
- If a diff already contains a real secret or a real member's data, do not paste that part. Stop and tell the author. Do not clean it up by sending it to the AI.

## Sequence and stop points

A stop point is a moment where a person must decide before anyone continues.

### A. Confirm the continuous integration check

Open the Actions tab and record one state: still running, green check, or red check.

- **Stop 1, not finished.** If the `pr-ci` check is still running, wait. A missing result is not a pass. Do not review as if the check were done.
- **Stop 2, the check is not a decision.** A green check is not permission to merge. A red check does not replace the human checklist and is not a human approval. Green means the commands in `pr-ci` passed. Red means a command failed. Neither says the change is right for PREIshare members. Open the checklist either way.

### B. A human starts the AI review

A person opens a chat assistant. They paste the system instruction from `docs/ci/ai-pr-review-prompts.md`, then one of its one-off task prompts, then the diff. They do not paste secrets or real member data.

- **Stop 3, no invented prompt.** If that system-instruction section is not open, stop and open it. Do not write a new standing rule on the spot, because a new prompt will not keep the output shape you can compare later. The AI does not start this step, and a GitHub Action does not start it.

The AI's notes are suggestions in the required output shape. They are not an approval.

### C. A human applies the judgment checklist

Open `docs/ci/human-judgment-checklist.md`. The human, not the AI, walks sign-in, money, privacy and product intent. For each AI finding, the human accepts it or rejects it after checking the evidence in the code.

- **Stop 4, unanswered checklist.** Do not approve while any checklist section is unanswered. An AI note you have not judged is not a decision. If the change could show a member's email, mishandle money, break who is signed in, or drift from what PREIshare is for, mark that section yourself even if the AI said nothing about it.

### D. Human approval

Only a person listed under "People who may approve" may approve the pull request.

- **Stop 5, wrong person or AI.** If you are not allowed to approve, stop and ask someone who is. Do not ask the AI to approve. Do not treat the AI notes as the approval. Any section marked fail or needs-info blocks approval.

### E. Merge

Merge means accepting the proposal so it becomes part of the shared project. Only a person listed under "People who may merge" may merge, and only after Stop 5 has a real human approval.

- **Stop 6, approval missing.** A green check plus AI notes is not enough. If the human approval is missing, do not merge. If any checklist section is fail or needs-info, do not merge.

## When the AI is wrong

Do not merge to keep moving. Write down what the AI missed or invented. Changing the system instruction in `docs/ci/ai-pr-review-prompts.md` is a later human decision. This runbook does not edit that file and does not edit the workflow file.

## Roles critique (completed 2026-12-10)

Each line is YES only because I compared this file to `docs/ci/pr-approval-roles.md` side by side.

- I opened `docs/ci/pr-approval-roles.md` and compared it to the "Who may act" section: YES
- Approver lines match that role map and no new role was invented: YES
- Merger lines match that role map: YES
- The AI is an advisor only and cannot approve or merge: YES
- This file does not add a GitHub Action and does not edit `.github/workflows/pr-ci.yml`: YES
