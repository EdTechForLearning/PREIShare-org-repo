# Environment variable name check: Saved Properties

This file records names only. It does not contain secret values, pasted keys, or connection strings.

Date: 2026-12-10

Compared:

- `.env.example` (names only; placeholders were not copied)
- `docs/setup/supabase-env-checklist.md`
- `docs/env-var-checklist.md`
- The code that reads these names: `src/lib/supabase.client.ts`, `src/lib/supabase.server.ts`, `src/lib/embeddings/generate.ts`
- The existing Vercel Hobby project and Production URL named in `docs/saved-properties/production-deploy-check.md` (not a Preview URL, not localhost)

No new Vercel project was created. No new Supabase project was created. No variable was added or changed in this check.

How the Production column was filled: the author opened the existing project's Environment Variables page with the Production environment selected and reported the names that are present. I did not see the dashboard. Any name not in that report is recorded as missing for Production.

## Name presence on the existing Production environment

| Name | In .env.example | In docs/setup/supabase-env-checklist.md | In docs/env-var-checklist.md | On existing Vercel Production | Counts for this ship |
| --- | --- | --- | --- | --- | --- |
| VITE_SUPABASE_URL | yes | yes | yes | present | present for Production |
| VITE_SUPABASE_ANON_KEY | yes | yes | yes | present | present for Production |
| SUPABASE_URL | yes | yes | yes | present | present for Production |
| SUPABASE_SERVICE_ROLE_KEY | yes | yes | yes | missing | missing, and not needed for Saved Properties (see below) |
| EMBEDDING_API_KEY | yes | no | yes | present | present for Production |
| EMBEDDING_MODEL (optional) | yes (commented out) | no | yes | missing | optional; the code falls back to its default |
| VITE_SUPABASE_SERVICE_ROLE_KEY | no | warned against | warned against | absent | correct: this name must not exist |

Extra names from the checklists: `EMBEDDING_API_KEY` and `EMBEDDING_MODEL`. The step started from four names, but `.env.example` and the code have five that matter, because search and More Like This need the embedding key.

Values copied into this file: none.

## What a missing name would break

One plain sentence per name, checked against the code and the two checklists. No values.

- If `VITE_SUPABASE_URL` is missing on Production: the browser client cannot find the existing Supabase project, so sign-in fails and `/saved` cannot load an investor's shortlist. The server also falls back to this name when `SUPABASE_URL` is not set, so it would break server paths too.
- If `VITE_SUPABASE_ANON_KEY` is missing on Production: neither the browser client nor the server client can make requests that Row Level Security protects, so sign-in and every saved-property read and write fail.
- If `SUPABASE_URL` is missing on Production: nothing breaks as long as `VITE_SUPABASE_URL` is set, because `src/lib/supabase.server.ts` reads `SUPABASE_URL` first and falls back to the `VITE_` name. It only matters if both are missing.
- If `SUPABASE_SERVICE_ROLE_KEY` is missing on Production: nothing in Saved Properties breaks. Only the admin client reads it, and no code uses that client. The saved-property server functions use the normal signed-in client. This name must never get a `VITE_` prefix, because that prefix would send a key that bypasses Row Level Security to every browser.
- If `EMBEDDING_API_KEY` is missing on Production: search and More Like This fail, because the embedding helper refuses to run without it. Sign-in, Save, Remove and the `/saved` list itself do not depend on it.
- If `EMBEDDING_MODEL` is missing on Production: nothing breaks. It is optional and the code falls back to its default model.

## Result

The names that Saved Properties needs to run on Production are present: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL` and `EMBEDDING_API_KEY`. The two missing names, `SUPABASE_SERVICE_ROLE_KEY` and `EMBEDDING_MODEL`, are not needed for this feature. The forbidden name `VITE_SUPABASE_SERVICE_ROLE_KEY` is absent.

## Agent correction log

- Invented a secret value or example key: no.
- Suggested a new Vercel or Supabase project: no.
- Preview-only names treated as missing for Production: the report listed Production names only, so any name not in it is recorded as missing.
- Service role key kept without a `VITE_` prefix: yes.
- Where the code differed from the starting template: the template listed four names and the code reads five that matter; it said a missing `SUPABASE_URL` would break server functions, but the server falls back to `VITE_SUPABASE_URL`; and it implied the service role key matters to this feature, but nothing in Saved Properties uses it.

## Not claimed here

- This note checks names only. It does not check that the values are correct, or that the running site picked them up.
- Saved Properties behavior on `/saved` is not checked in this note.
