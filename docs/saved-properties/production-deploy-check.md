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
- 404 or NOT_FOUND on the first check: yes, but only for `/saved`, and only in the seconds right after the merge while the deployment was finishing. The route was not on `main` before the merge, so it returned 404 then. A few seconds later `/saved` redirected to `/login`.
- I investigated the existing project only as far as waiting for the deployment to finish. I did not change the server adapter, did not create a new Vercel project, and did not set outputDirectory to dist. `/` returned 200 throughout, which is the sign the adapter is working.
- A build log that says Ready does not override a live 404: acknowledged

## Saved Properties on Production

- `/saved` signed out: HTTP 307 redirect to `/login`, and `/login` returned 200 (checked by command-line request).
- Signed in: Save, Remove, the Saved page and More Like This were reported as working on the Production site after the merge, by the person who tried them in a browser. I did not test the signed-in behavior myself.

## Secrets

- This file has no API keys, service-role keys, tokens, cookies, or .env values.

## Not claimed here

- Environment-variable names are not checked in this note.
- Signed-in behavior is reported, not independently tested here.
