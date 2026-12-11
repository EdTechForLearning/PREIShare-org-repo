# Saved Properties merge record

Date: 2026-12-10

## The pull request

- Pull request: #2, "Merge pull request #2 from info3330ib/feature/saved-properties"
- Link: https://github.com/info3330ib/PREIShare-org-repo/pull/2
- From branch: `feature/saved-properties`
- Into: `main` of `info3330ib/PREIShare-org-repo`, the repository the Hobby project deploys from
- Merge commit: `b2133b07af001223ad3583984fa8da86aadfe483` (short: `b2133b0`)
- Merged at: 2026-12-10 21:10 (UTC-7), from the merge commit's timestamp
- Merge commit author: `info3330ib`
- Every commit from the branch is contained in `main` after this merge.

## What had to be true before the merge

- The existing `quality` check from `.github/workflows/pr-ci.yml` passed on the pull request (reported by the author).
- A person other than the author approved it. Approved by Andrew M.
- Two-account check in a browser, confirmed by the author before the merge: a second investor did not see the first investor's saved properties.
- The owner bypass on the branch rule was not used, because a separate reviewer approved (reported by the author).
- Supabase project check, confirmed by the author before the merge: the project reference ID where the migration was applied matches the one the live site's environment variables point at. The ID itself is not written here.

## Human judgment checklist outcomes

From `docs/ci/human-judgment-checklist.md`, as reported by the author. The evidence behind each outcome is not recorded here.

| Section | Outcome |
| --- | --- |
| Sign-in | pass |
| Money | pass |
| Privacy | pass |
| Product intent | pass |

No obvious security leaks or flaws were found. After the merge, the features were reported working on Production as they did before the merge.

## After the merge

- The Production deployment and the live check are in `docs/saved-properties/production-deploy-check.md`.
- The practice pull request with a planted privacy mistake (#1) is separate and was not merged.

## Secrets

- This file has no API keys, tokens, cookies, `.env` values, or Supabase project identifiers.
