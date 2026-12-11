# Saved Properties production verification

## Result

- Result: PASS
- Checked at: 2026-12-10 (command-line checks at 21:41 -0700; the browser walkthrough time was not recorded)
- Checker: Isaac B (info3330ib)

## Production URL

- Stable Production URL: https://prei-share-org-repo-self.vercel.app/
- This is the existing Hobby project's Production address from `docs/saved-properties/production-deploy-check.md`. It is not a Preview URL, localhost, or a dashboard URL.

## HTTP status and screen

- `/`: HTTP 200, with and without following redirects, same URL at the end (command-line request).
- `/saved` while signed out: 307 to `/login`, then 200 at `/login` (command-line request).
- `/login`: HTTP 200 (command-line request).
- Host 404 or NOT_FOUND text in the `/` response: none found.
- What rendered in the browser: the PREIshare app, seen during the signed-in walkthrough below. The home screen was not described separately, so its exact contents are not recorded here.

## Investor A walkthrough

- Account label: Investor A (no password recorded)
- Saved a listing: worked as expected
- `/saved` after save: worked as expected
- More Like This: populated normally
- Removed one saved property: worked as expected

## Investor B privacy check

- Second account label: Investor B (no password recorded)
- Could B see A's saved property: no
- B's `/saved` screen: A's saved listing did not appear on B's saved list
- More Like This on B: populated normally

## Deployment logs

- Project: existing Hobby project, not a new project
- Deployment: Production deployment `dpl_Gbvop67mRQEtjhHE49SYgn2goQDG`, named in `docs/saved-properties/production-deploy-check.md`
- Log view label: Vercel logs
- Time window: not recorded
- What the logs showed: the log view was empty
- Secret values pasted: no

An empty log view means there was nothing to read. It is not evidence of success or failure, and this check does not rely on it.

## Comparison

- Local checklist `docs/saved-properties/verification-checklist.md`: already completed; this file does not reopen it as unfinished work
- Mismatches with that checklist: none reported
- Mismatches with `docs/saved-properties/demo-script.md`: that file does not exist in the repo, so there was nothing to compare against
- Env name check `docs/saved-properties/env-var-verification.md`: already done; no secret values copied here

## Fail rules applied

- Proof address was Preview, localhost, or a dashboard URL: no
- A 404 was treated as success: no
- Overall Result matches the evidence above: yes

## Out of scope

- No new hosting project
- No application code changes in this check
- No second properties table, embedding column, or CI workflow

## Raw notes

Reported by the checker after the browser walkthrough on Production: Investor A saved a listing and the save worked as expected, `/saved` and More Like This worked as expected, and removing worked as expected. Investor B's saved list did not show Investor A's listing, and More Like This populated normally on both accounts. The Vercel logs were empty.
