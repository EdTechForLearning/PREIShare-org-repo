// BROWSER-SAFE. Reads only the two public variables from .env.example:
// VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. The anon key is public by
// design; it is safe only because Row Level Security protects the data.
//
// Never read a server-only secret here (see docs/env-var-checklist.md for which
// variables those are), and never import ./supabase.server from this file or
// from anything the browser loads.
//
// Who may import this file: browser code only.
//
// Heads up: TanStack Start denies imports of `*.client.*` files in the server
// build, and route components are also rendered on the server, so by default
// ANY import of this file from routed code (static or dynamic) fails
// `npm run build`. Nothing imports it today, because sign-in, sign-up and
// sign-out run in server functions (src/lib/auth/session.ts). To use it from a
// component, set `importProtection.server.excludeFiles: ['**/supabase.client.ts']`
// in vite.config.ts. That file is on the do-not-edit list in AGENTS.md, so get
// sign-off first. Tested 2026-12-02: with that option the build passes.
import { createClient } from '@supabase/supabase-js'
import type { Database } from './supabase/types'

export function createBrowserSupabaseClient() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    throw new Error(
      'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. See docs/setup/supabase-env-checklist.md.',
    )
  }

  return createClient<Database>(url, anonKey)
}
