# Production deploy check: merge reached the existing Hobby project

Date: 2026-12-10
Checked after the merge to main: yes

## Files I read

- docs/vercel-hobby-setup.md
- docs/saved-properties/production-readiness.md
- docs/saved-properties/merge-record.md

## Same project

- Host: the existing Vercel Hobby project from docs/vercel-hobby-setup.md
- Plan: Hobby (free). No new Vercel project. No new GitHub repository.
- Production branch for this project: main
- Created a second hosting project for this check: no

## Stable Production URL

- Production URL: https://prei-share-org-repo-self.vercel.app/
- Copied from docs/vercel-hobby-setup.md: yes
- This address has no branch name and no long git hash: yes
- Used localhost as proof: no
- Used a Vercel dashboard URL as the site address: no

## URLs I did not accept

- Preview or git-hash URL I saw: none shown
- Accepted a Preview URL as proof: no
- Accepted a git-hash deployment URL as proof: no
- Why: only the stable Production URL is the sponsor's site.

## Deployment from the merge

- Merge commit from docs/saved-properties/merge-record.md: b2133b07af001223ad3583984fa8da86aadfe483 (short: b2133b0)
- Production deployment id: dpl_Gbvop67mRQEtjhHE49SYgn2goQDG (reported by the person who read it in the Vercel dashboard)
- Deployment git commit: b2133b0 (reported by the person who read it in the Vercel dashboard)
- Merge commit and deployment commit match: yes (b2133b0 on both, as reported from the dashboard)
- Deployment target: Production (as reported)
- Source branch: main
- This deployment is a Preview deployment: no (as reported)

## Live check

- Final HTTP status on the stable Production URL `/`, after following redirects on this same host: 200 (checked by command-line request on 2026-12-10 after the merge)
- Wrote "below 500" or "not a 5xx" as success: no
- What rendered: the app's pages loaded. The signed-out page title is still the starter's "TanStack Start Starter", the same as before this feature.
- Saw the PREIshare app (not a host 404 / NOT_FOUND page): yes
- 404 or NOT_FOUND on the first check: no. `/` returned HTTP 200 when checked after the merge.
- No 404 was seen on `/`, so I did not change the server adapter, did not create a new Vercel project, and did not set outputDirectory to dist.
- A build log that says Ready does not override a live 404: acknowledged

## Secrets

- This file has no API keys, service-role keys, tokens, cookies, or .env values.

## Not claimed here

- Environment-variable names are not checked in this note.
- Saved Properties behavior on `/saved` is not checked in this note.
- This note only shows that the merge commit is the Production deployment on the existing Hobby project and that the stable URL returns HTTP 200 and renders the app.
