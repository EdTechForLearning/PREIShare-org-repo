# Environment variable checklist

**Date:** 2026-12-02
**Audience:** anyone adding, reading or reviewing environment variables, including beginners.
**Source of the rules:** [sponsor-auth-requirements.md](sponsor-auth-requirements.md), sections 4 (non-goals), 6 (threat T3) and 7 (environment notes).
**Setup steps:** [setup/supabase-env-checklist.md](setup/supabase-env-checklist.md) says where to click in Supabase and how to run the smoke checks. This file is the short rulebook for which variable is allowed where.

## The two rules

1. **Only names starting with `VITE_` are exposed to the browser** by this app's build tool. Anything with that prefix ships inside the downloaded JavaScript, so it must be safe for the whole world to read.
2. **A secret never gets a `VITE_` prefix,** is never imported by a file the browser loads, and never goes into git, a chat message or a screenshot.

## Variables

Names and purposes only. Real values live in a git-ignored `.env.local` on each machine and in the host's settings (Vercel) in production. The template with placeholders is `.env.example`.

| Variable | Client-safe or server-only | Used for | Why | Never do this |
| --- | --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | **Client-safe** | The project address. Read by the browser client (`src/lib/supabase.client.ts`) and by the server clients | It is an address, not a secret | Nothing special; just do not confuse it with a database connection string, which is secret |
| `VITE_SUPABASE_ANON_KEY` | **Client-safe**, but only because Row Level Security is on | Normal requests as a signed-in user or a visitor. The server client (`src/lib/supabase.server.ts`) uses it plus the user's session, so RLS applies | It is designed to be public; the database rules, not the key, protect the data | Do not treat it as a way around RLS, and do not rely on it alone if a table has no policies |
| `SUPABASE_URL` | Not a secret; the server-side name for the same address | Server code reads it first and falls back to `VITE_SUPABASE_URL` | Lets server code read the address without the `VITE_` name | Do not put a different value in it than `VITE_SUPABASE_URL` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only secret** | The admin client in `src/lib/supabase.server.ts` (no app feature uses it) and the one-off local seed script `scripts/seed-property-embeddings.ts`, run from your own computer. **The deployed app never needs it** | It bypasses Row Level Security completely, so whoever holds it can read and change every sponsor's data | See below |
| `SEED_OWNER_EMAIL` | Not a secret, but personal: keep it in `.env.local` only | `scripts/seed-property-embeddings.ts` only: the sign-in email of the demo sponsor who will own the ten sample listings | Picks who owns the sample rows. Nothing in the app reads it | Never a `VITE_` name. Not needed on Vercel |
| `EMBEDDING_API_KEY` | **Server-only secret** | `src/lib/embeddings/generate.ts`, reached by the seed script and by the search route (marked server-only, so a client import fails the build). Read inside the function, never at module scope | Pays for and authorizes calls to the embedding service; anyone holding it can spend your quota | Never a `VITE_` name, never committed, never in chat. Real value only in git-ignored `.env.local` |
| `EMBEDDING_MODEL` | Not a secret (optional) | Same file. Defaults to `text-embedding-3-small` when unset. Must output 1536 numbers, the size of the database column | A model with another output size is rejected (`DIMENSION_MISMATCH`) | Saved into `embedding_model` with each vector |

### Never do this with the service-role key

- Never give it a `VITE_` name, for example `VITE_SUPABASE_SERVICE_ROLE_KEY`.
- Never import or read it in a React component, a route component, a form, or any file the browser loads.
- Never use it for a sponsor's normal reads and writes. Those use the anon key plus the user's session so RLS applies.
- Never commit it, paste it into a chat or a prompt, put it in a screenshot, or write it into a document.
- Keep it out of the hosting provider's settings until a feature needs it. When you add it there, mark it **Sensitive**.
- If it is ever committed or shared, treat it as leaked: rotate it in Supabase first, then clean up. Deleting the file does not remove it from git history.

## Git protection

| What | Rule | Check |
| --- | --- | --- |
| `.env`, `.env.local`, `.env.*.local`, `.env.production` and similar | Ignored. `.gitignore` has `.env`, `.env.*` and `!.env.example` | `git check-ignore -v .env.local` prints a rule |
| `.env.example` | Tracked, placeholders only | `git check-ignore -v .env.example` prints nothing, and `git ls-files` lists it |
| Any real env file | Never appears in `git status` as something to add | `git status` shows no `.env` or `.env.local` |

## Before every commit

- [ ] `git status` does not list a real env file.
- [ ] `git ls-files | grep -i "\.env"` prints only `.env.example`.
- [ ] `.env.example` holds placeholders such as `your-...`, with no long `eyJ...` string and no `sb_secret_` or `sb_publishable_` value.
- [ ] `git grep -n SUPABASE_SERVICE_ROLE_KEY -- src` shows it only inside `src/lib/supabase.server.ts` (and a comment in `client.ts`).
- [ ] No new `import.meta.env.VITE_` name has been added for something secret.
- [ ] Nothing the browser loads imports `src/lib/supabase.server.ts`. The framework enforces this: its `.server.ts` name makes `npm run build` fail with "Import denied in client environment" (tested 2026-12-02).

## Before a release

- [ ] After `npm run build`, no file in `.output/public` contains the service-role key value or the text `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] The key value appears in no tracked file and no commit in git history.
- [ ] The hosting settings contain only the variables this checklist lists, with the service-role key present only if a feature needs it.

These are the checks recorded as rows 5.1 to 5.5 in [verification/sprint4-auth-listings-checklist.md](verification/sprint4-auth-listings-checklist.md).
