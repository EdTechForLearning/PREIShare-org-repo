# PREIshare PR CI — End-to-End Verification Log

**Date:** 2026-11-28
**Verifier:** Jackson Nieporte
**Repo / branch used:** `oakshone/PREIShare-org-repo`, `main` working tree (local dry-run), then branch `ci/pr-checks` (draft PR in the fork)
**Inputs checked:**
- `.github/workflows/pr-ci.yml`
- `docs/ci/ci-scripts-notes.md`
- `docs/ci/branch-protection-checklist.md` (missing at the start; written 2026-11-28 during this check)
- `docs/ci/ai-pr-review-prompts.md`

---

## 1. Static workflow review

| Check | Result (pass/fail) | Evidence / notes |
| --- | --- | --- |
| Triggers on `pull_request` (branches as designed) | Pass | `on: pull_request: branches: [main]`, as in `pipeline-design.md` |
| Job name(s) clear for GitHub status checks | Pass | Job `pr-checks`, shown as **`PR checks`** |
| Step order: checkout → runtime setup → install → typecheck → build → lint → test | Pass (different order, on purpose) | Actual: checkout → setup Node → install → **lint → typecheck → test → build**. `pipeline-design.md` puts cheaper checks first |
| Each `run:` matches scripts in `docs/ci/ci-scripts-notes.md` | Pass | `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`: all 5 match the table |
| Caching / dependency install strategy present and sensible | Pass | `actions/setup-node@v4` with `cache: npm` (keyed on `package-lock.json`); `npm ci`; build output not cached |
| Fail-fast behavior acceptable (failed step fails the job) | Pass | No `continue-on-error`; steps run in order and stop at the first failure |
| No plaintext secrets or unsafe `${{ }}` expansions in logs | Pass | No `env:`, no `secrets.*`, no `${{ }}` at all; `permissions: contents: read` |

**Static review summary:** The workflow matches the design and the scripts notes, runs read-only and
uses no secrets. Two things need work but don't break it: the header and Typecheck comments are
out of date ("Scaffold only…", "once Build is added"), and there is no `concurrency` block, so a new
push doesn't cancel the older run. The workflow wasn't edited during this review.

---

## 2. Local CI command dry-run

Run the same sequence CI will run. Copy commands from `docs/ci/ci-scripts-notes.md`.
*(Rows are in the order `pr-ci.yml` runs them.)*

| Step | Exact command | Exit (pass/fail) | Notes |
| --- | --- | --- | --- |
| Install | `npm ci` | Pass (0) | 3 s, "added 302 packages" |
| Lint | `npm run lint` | Pass (0) | 1 s, 0 problems |
| Typecheck | `npm run typecheck` | Pass (0) | 1 s, no type errors |
| Test | `npm run test` | Pass (0) | <1 s, "All checks passed." |
| Build | `npm run build` | Pass (0) | 3 s, build completed |

**Environment notes:** Node 24.12 / npm 11.6 locally (CI uses Node 22), macOS, no `.env` values
needed. Afterwards `git status` showed no change to `package.json`, `package-lock.json` or
`src/routeTree.gen.ts`.

**Local dry-run summary:** The full sequence passed on the first try; nothing broke. It hasn't run
on GitHub yet, and the local Node version differs from CI.

---

## 3. PR → CI loop checklist

Use `docs/ci/branch-protection-checklist.md` as the source of checklist items.

| Checklist item | Status (Ready / Needs work / Blocked) | Evidence |
| --- | --- | --- |
| Workflow runs on pull requests | Ready | Draft PR in the fork (`ci/pr-checks` → `main`): first run failed at Install (cycle 1, section 5); re-run after the fix passed ✅. Green run: https://github.com/oakshone/PREIShare-org-repo/actions/runs/46182425898/job/141094752381?pr=2 (fork PR #2). Note: on the org repo's PR #26 (`EdTechForLearning`) the checks didn't start |
| Check names suitable as required status checks | Ready | `PR checks` (job `pr-checks` in workflow `PR CI`). Only selectable after a first run |
| Concurrency / duplicate-run behavior acceptable | Needs work | No `concurrency:` block; old runs aren't cancelled |
| Human still required for merge (CI ≠ auto-merge) | Ready (by process) | Workflow has no merge step; prompt pack forbids AI approval. Not enforced until branch protection is on |
| Branch protection readiness gaps listed | Ready | Listed in `branch-protection-checklist.md` → "Readiness gaps" (8 items) |

**PR loop summary:** A teammate opening a PR tomorrow would get a real signal from `PR checks`,
since the same commands pass locally. It isn't a gate yet: branch protection isn't on, so a red X
wouldn't stop a merge.

---

## 4. AI-assisted review dry-run (human remains accountable)

**Sample change used:** A made-up risky diff (not in the codebase) with 2 planted problems:
- `supabase/migrations/20261128000000_open_sponsor_listings.sql` adds a `USING (true)` read policy
  on `property_listings` for `anon` and `authenticated`.
- `src/routes/dashboard/listings/index.tsx` creates a Supabase client with
  `VITE_SUPABASE_SERVICE_ROLE_KEY` in browser code.

**Prompt chosen:** Prompt 2 — Risk flags (auth, Supabase, migrations)
**Tool category used:** chat-assistant

**Attempt 1 (didn't count):** Only the diff was pasted, without the prompt text. The assistant
noticed both problems but had no instructions, so it asked "what would you like me to do?" No
severity labels, no questions. This was a usage mistake, not a prompt problem.

**Attempt 2:** The full Prompt 2 text with the diff in place of `<PASTE DIFF OR FILE HUNKS HERE>`,
in a new chat.

**AI output — what helped:**
- Flagged both planted problems as **high**, each with its file named.
- Explained why each matters for PREIshare (the service-role key in a `VITE_` variable is readable
  in the browser and bypasses RLS; `USING (true)` is only allowed on sample data).
- Said the key should be treated as exposed and probably rotated.
- Found 2 extra medium risks: the migration doesn't show `ENABLE ROW LEVEL SECURITY`, and the
  `/dashboard` guard doesn't limit what a service-role client can read or write.
- Every flag ended with a question for the reviewer.
- Said what it didn't check (migration history, existing policies, the deployed bundle) and said it
  does not approve or merge and doesn't show the code is safe.

**AI output — problems (if any):**
- One guess: item 4 says owner IDs "may come from request input", which the diff doesn't show. It
  was worded as a question, so it didn't count as a made-up bug.
- No approval, LGTM or "CI passed" claims.

**Human judgment call:** Request changes. A service-role key in browser code and an open read rule on
sponsor data both have to be fixed before merge: use the normal client with the user's session, and
an `owner_id = auth.uid()` policy (or confirm the table is sample data only).

**Prompt fix applied?** No. Attempt 2 met every check; attempt 1 failed because the prompt text was
missing, not because of the prompt.

---

## 5. Assess → fix → re-verify cycles

| Cycle | What failed | Fix applied (file + change) | Re-verify result |
| --- | --- | --- | --- |
| 1 | First real GitHub run (draft PR in the fork, `ci/pr-checks`): **Install failed**. `npm ci` exited 1 with `EUSAGE`, "Missing: @emnapi/core@1.11.3 / @emnapi/runtime@1.11.3 from lock file". The local dry-run had passed because the lockfile was written by npm 11 (Node 24) and CI uses npm 10 (Node 22), which wants entries npm 11 leaves out. Reproduced locally with `npx npm@10 ci` | `package-lock.json` only: rewritten with `npx npm@10 install --package-lock-only` (adds the 2 missing optional entries plus a few nested ones; no installed version changed; `package.json` untouched) | Local: `npx npm@10 ci` and `npm ci` (npm 11) both pass (305 packages); lint, typecheck, test, build pass. **GitHub re-run: passed (green), all steps** |

Residual risk: lockfiles written with npm 11 can drop these entries again. If someone runs
`npm install` on npm 11 and commits the lockfile, CI's Install step will catch it the same way.
Lesson: the local dry-run used a different npm than CI, so it couldn't catch this.

---

## 6. Gate credibility decision

**Overall gate status:** Credible with known gaps

**Known gaps still open:**
1. Checks ran green on the fork only; they didn't start on the org repo's PR #26.
2. Branch protection not on for `main` (confirmed 2026-11-28), so CI can't block a merge.
3. No `concurrency` block; stale comments in `pr-ci.yml`.
4. Planned checks not in the workflow yet: route tree committed, no secrets in browser files,
   invalid fixture still fails, signed-out smoke test, optional dependency audit.
5. `npm run test` covers only the embedding size; no tests for auth or RLS.

**Safe for Sprint 6 stakeholder handoff?** Yes with caveats

**Notes for Step 12 handoff:**
- Every PR to `main` runs install, lint, typecheck, test and build in one job, `PR checks`, with no secrets.
- All five steps pass locally and on GitHub; the first GitHub run caught a real lockfile problem, which was fixed.
- CI is a signal, not a gate, until branch protection requires `PR checks`.
- AI review prompts are advisory only; a named human approves and merges.
- Next: concurrency, the planned extra checks, and a decision on the dependency audit.
