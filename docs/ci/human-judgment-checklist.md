# PREIshare human-judgment checklist

**Date:** 2026-12-10
**Written for:** the person reviewing a pull request, including beginners.

This checklist is the human gate for a pull request. A pull request is a proposal to change the shared project. A person marks this list. The AI advisor may suggest notes. It may not mark these outcomes, approve the pull request, or merge it.

Merge means accepting the proposal so its changes become part of the main shared copy, `main`.

This file does not replace `.github/workflows/pr-ci.yml`. That workflow already installs dependencies, lints, typechecks, tests and builds. Do not re-run those commands as items on this checklist. A green `quality` check is required evidence that those commands passed. It is not permission to merge, and it says nothing about the four risks below.

Who may approve and who may merge is written only in `docs/ci/pr-approval-roles.md`. This checklist names no one itself. The AI role stays an advisor only. AI notes, if you read them, follow the shape in `docs/ci/ai-pr-review-prompts.md`. This checklist is how a human accepts or rejects those notes. It is not a second copy of that prompt pack.

In this repo a "member" means a signed-in person: a sponsor who lists properties, or an investor who looks at them.

## How a human uses this file

1. Wait until the `quality` check has a result. If it is red, stop. Do not use this checklist to override a failed automatic check.
2. Read AI advisor notes only as suggestions. Each finding has a question for you. Answer it from the code, not from the AI's wording.
3. For each of the four sections, look at the evidence, write one line saying what you looked at, and mark exactly one outcome: pass, fail, or needs-info. Do this even when the change seems unrelated, because "I opened these files and found nothing" is the evidence.
4. If any section is fail or needs-info, a human must not merge, even when `quality` is green.
5. Only a person named in the roles document may approve. This checklist does not click Approve or Merge.

## Sign-in

### Risk in PREIshare terms

Sign-in is how a member proves who they are so the dashboard shows that member's own information. The risk is that a change lets the wrong person in, keeps someone signed in who should be signed out, lets a signed-out visitor reach a page or the search route, or shows one sponsor another sponsor's listings after login.

### Evidence a human needs

- The diff (the lines added or removed) for login, logout, sessions, route guards or who is signed in. In this repo that means `src/lib/auth/session.ts`, the `beforeLoad` guards in `src/routes/dashboard.tsx` and `src/routes/search.tsx`, the 401 for signed-out callers in `src/routes/api/properties/search.ts`, and the cookie settings in `src/lib/supabase.server.ts`.
- A note of whose data a signed-in member should see. For sponsors it is only their own listings, as written in `docs/data-model-and-rls-matrix.md`.
- If no sign-in file changed, the files you opened and a sentence saying you found no new page or route that reads member data without a signed-in check.

The AI's confidence is not evidence.

### What the AI is not allowed to decide

The AI must not decide that sign-in is safe, must not mark pass, fail or needs-info, and must not approve or merge.

### Outcomes

- **pass**: A human saw the diff and the member-data rule, and this change does not let the wrong person in or show another member's data.
- **fail**: A human saw a sign-in or session problem, a removed guard, or another member's data shown after login. Fail blocks merge even if `quality` is green.
- **needs-info**: A human cannot tell who the change signs in or whose data it shows. This is not a pass. Do not merge until the missing fact is written down and the section is marked again.

## Money

### Risk in PREIshare terms

Money means any amount a member pays, owes or sees, including a balance, a price or a refund. Today PREIshare has no payments, billing or refunds, and the only amounts in the app are a listing's asking price and currency. The risk is a wrong or misleading amount shown or stored, the wrong person able to change one, or a money feature appearing without anyone deciding it should. Billing is an area the project rules say to avoid unless a task asks for it (`AGENTS.md`).

### Evidence a human needs

- The diff, searched for amounts, prices, currencies, payments, billing or refunds. In this repo that includes `asking_price` and `currency` and the formatting in `src/lib/format.ts`.
- The screen or file where a member would see that amount.
- If the change has no money words, the files you opened and a sentence saying you found none.

### What the AI is not allowed to decide

The AI must not decide that an amount is correct, must not mark the money outcome, and must not approve or merge.

### Outcomes

- **pass**: A human checked the diff and either found no money change, or found one and confirmed the amount and who can see or edit it.
- **fail**: A human found a wrong amount, a hidden money change, a new payment or billing feature nobody asked for, or the wrong person able to change an amount. Fail blocks merge even if `quality` is green.
- **needs-info**: A human sees money words but cannot tell who is charged or who can see the amount. Do not merge until that fact is known.

## Privacy

### Risk in PREIshare terms

Privacy means keeping a member's private details from people who should not see them. In PREIshare that includes a member's email address and the details of a sponsor's listings. The risk is a leak: a private field on a public page, in an error message, in a log, in search results for someone else, or in a value that ships to every browser.

### Evidence a human needs

- The diff, read for email addresses, names, owner ids or other private fields. Today the dashboard header shows the signed-in member's own email to that member (`src/components/dashboard/Header.tsx`), which is expected. Showing it to anyone else is not.
- Who can reach the data: the owner-only Row Level Security on `property_listings`, any use of the service-role (admin) client, and anything with a `VITE_` prefix, which is sent to every browser.
- A human statement of who is allowed to see each private field the change touches.

An AI sentence that says "looks fine" is not evidence. A suggested finding is only a hint to check.

### What the AI is not allowed to decide

The AI must not decide that a privacy leak is acceptable, must not mark the privacy outcome, and must not approve or merge.

### Outcomes

- **pass**: A human read the diff and confirmed private member fields are not shown to the wrong audience.
- **fail**: A human found a private field, such as a member email, exposed to the wrong audience, or found a key or secret that would be exposed. Fail blocks merge even if every automatic command passed.
- **needs-info**: A human cannot tell who can see a private field. Do not merge until the audience is known.

## Product intent

### Risk in PREIshare terms

Product intent is what PREIshare is for and who it serves. The overlay brief (`docs/ci/ai-review-overlay-brief.md`) names this risk but does not state the purpose, so the purpose comes from `docs/onboarding/team-orientation-notes.md`, section 1, which says PREIshare "takes real-estate data from many different sources, documenting property, market trends, sales, things of that sort to help people make an educated decision when dealing with buying or selling property." The risk is drift: the change still builds and tests, but serves a different goal, a different audience, or a job that sentence does not cover.

### Evidence a human needs

- That sentence from the orientation notes. Do not invent a new purpose.
- The pull request description, compared with that sentence.
- The diff, checked for a new audience or a new job the product was not meant to do.

### What the AI is not allowed to decide

The AI must not decide that a change matches product intent, must not rewrite the product purpose, and must not approve or merge.

### Outcomes

- **pass**: A human compared the change to the purpose sentence and it still serves it.
- **fail**: A human found drift from that purpose. Fail blocks merge even if `quality` is green.
- **needs-info**: The purpose sentence does not clearly cover this change, or the description does not say what problem it solves. Ask a human stakeholder. Do not let the AI invent the purpose.

## Merge rule

- Any **fail** blocks merge, even when the `quality` check is green.
- Any **needs-info** blocks merge until a human records the missing fact and marks that section again.
- All four sections must be **pass**, and `quality` must be green, before a human approver may approve.
- A change that touches privacy, sign-in or money also needs a second human's approval, as `docs/ci/pr-approval-roles.md` requires.
- This checklist never authorizes the AI to approve or merge.
- GitHub does not enforce any of this by itself. It is a team rule until an admin turns on the required check and the approval requirement (`docs/ci/branch-protection-checklist.md`).

## What this checklist does not do

Do not add checklist tasks that repeat the commands already in `.github/workflows/pr-ci.yml`: install, lint, typecheck, test and build. If any of those fail, the automatic check is red and this checklist does not waive them. If they pass, this checklist still runs.

## Practice box (not the sample pull request)

This box is blank on purpose. Fill it in yourself to practice the rule that a fail blocks merge even when the check is green. Use an imaginary one-sentence change. Do not open a pull request for it, and do not call it the sample review. If you mention an email, use a fake address such as member@example.com. Never put a real member's details here.

- Imaginary change: Search page adds each result's owner email to the results, so a signed-in sponsor can see who else listed a property. test@test.com would appear next to each listing.
- `quality` check result for it: green
- Section marked: privacy
- Outcome: fail
- Why a green check does or does not allow merge here: command shows the code works but nothing tests whos can see the email so the sponsors address is shown to potentially the wrong people.
