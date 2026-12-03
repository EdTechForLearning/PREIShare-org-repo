# Supabase environment setup checklist (PREIshare Sprint 4)

**Audience:** anyone setting up the project for the first time, including beginners.
**Source requirements:** [sponsor-auth-and-listings-brief.md](../requirements/sponsor-auth-and-listings-brief.md), sections 6 (success criteria) and 7 (server-only boundary).

## Purpose

Give the app the Supabase address and keys it needs, in a way that keeps the secret key out of the browser and out of git. This step is configuration only: no login screens, no tables and no feature code.

## The three values, and who may see them

| Variable | Safe in the browser? | What it is |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | **Yes (public)** | Your project's address |
| `VITE_SUPABASE_ANON_KEY` | **Yes (public)**, but only because Row Level Security (RLS) is on | The key the browser uses. In newer dashboards it may be labeled "publishable" |
| `SUPABASE_SERVICE_ROLE_KEY` | **No. Server only** | Skips RLS completely. In newer dashboards it may be labeled "secret". Treat it like a password |
| `SUPABASE_URL` | Not a secret | The same address, for server code that reads variables without the `VITE_` prefix |

**Rule:** the service-role key must **never** ship in the client bundle, appear in a file the browser loads, or be committed to git. Only names starting with `VITE_` are exposed to the browser by this app's build tool, so a secret must never start with `VITE_`.

## 1. Supabase dashboard

- [ ] Sign in at the Supabase dashboard and create a project for PREIshare (or open an empty one for this sprint). Wait until it shows as ready (a minute or two).
- [ ] Save the **database password** in a password manager. It is not one of the API keys, and it never goes in the repo.
- [ ] Open **Project Settings, then API**.
- [ ] Copy the **Project URL**.
- [ ] Copy the **anon / publishable key**.
- [ ] Copy the **service_role / secret key**. Keep it in a private note or password manager only. Never paste it into chat, a screenshot, a commit or client code.

If the dashboard uses different names, match by purpose: one key is safe for the browser when RLS is on, and the other bypasses RLS and is server-only.

## 2. Repo files

| File | Committed to git? | Contents |
| --- | --- | --- |
| `.env.example` | **Yes** | Variable names and placeholder values only |
| `.env.local` (or `.env`) | **No, local only** | The real values you paste in |
| `.gitignore` | **Yes** | Ignores `.env`, `.env.*` and `*.local`, but not `.env.example` |

- [ ] Copy `.env.example` to `.env.local` and paste the real values into the copy yourself. Do not ask an AI assistant or any tool to store your real service-role key.
- [ ] Check git ignores the real file: `git check-ignore -v .env.local` prints a rule. (Use your real file name if it is `.env`.)
- [ ] Check git does not ignore the example: `git check-ignore -v .env.example` prints nothing.
- [ ] Run `git status`. The real env file must not be listed. Only `.env.example` may appear, as a new file to commit.

## 3. Public versus server-only rules

- [ ] `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are the only variables that start with `VITE_`.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` has no `VITE_` prefix, and no other name for it does either (for example, never `VITE_SUPABASE_SERVICE_ROLE_KEY`).
- [ ] No file in `src/` that runs in the browser reads `SUPABASE_SERVICE_ROLE_KEY`. Search: `git grep -n SUPABASE_SERVICE_ROLE_KEY -- src` should find nothing until a server-only module exists.
- [ ] `.env.example` and this checklist contain no real key material.

## 4. Smoke checks before feature work

- [ ] Restart the dev server (`npm run dev`) after creating or editing the real env file. The app should still start.
- [ ] Confirm no tracked file contains the secret. This prints file names only, not the key:
      `git grep -lF "$(grep '^SUPABASE_SERVICE_ROLE_KEY=' .env.local | cut -d= -f2-)"` should print nothing.
- [ ] After `npm run build`, confirm the secret is not in the client files. This prints file names only:
      `grep -rlF "$(grep '^SUPABASE_SERVICE_ROLE_KEY=' .env.local | cut -d= -f2-)" .output/public` should print nothing.
- [ ] Run `npm run typecheck`. It should still exit 0.

## 5. If a secret is ever committed

Treat it as leaked. Deleting the file in a later commit does not remove it from git history. In the Supabase dashboard, rotate (replace) the key, update your local env file and the host's settings, and then clean up the repository.

## 6. Hosting (later)

The hosting provider (Vercel) needs the same split: the `VITE_` values for the client build, and the service-role key only as a server-side secret in the provider's dashboard, never in the repo.

## 7. What comes next

Later steps in this sprint: the data model, migrations and RLS policies, then the Supabase clients that read these variable names. This checklist deliberately adds no application code.
