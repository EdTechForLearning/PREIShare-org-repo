// SERVER-ONLY. Never import this file from a component, a route's component,
// or anything else the browser loads. Both functions are wrapped in
// createServerOnlyFn, so calling them in the browser throws instead of running.
//
// Who may import this file: server code only, such as the server functions in
// src/lib/auth/session.ts and src/server/listings.ts.
//
// The `.server.ts` name is a guard, not just a label: TanStack Start denies
// imports of `*.server.*` files in the browser build. Tested 2026-12-02: a route
// component that imports this file makes `npm run build` fail with "Import
// denied in client environment".
//
// Env names match .env.example and docs/env-var-checklist.md: SUPABASE_URL (or
// the public VITE_SUPABASE_URL), VITE_SUPABASE_ANON_KEY and, for the admin
// client only, SUPABASE_SERVICE_ROLE_KEY.
//
// Env is read when a function is called, never at module load, and each
// function builds its own client. There is no shared client that mixes keys.
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { createServerOnlyFn } from '@tanstack/react-start'
import { getCookies, setCookie } from '@tanstack/react-start/server'
import type { Database } from './supabase/types'

const CHECKLIST = 'See docs/setup/supabase-env-checklist.md.'

// The URL is not secret. SUPABASE_URL is the server-side name; the public
// VITE_ name holds the same value and is an accepted fallback.
function readUrl(): string {
  const url = process.env.SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL
  if (!url) throw new Error(`Missing SUPABASE_URL. ${CHECKLIST}`)
  return url
}

/**
 * The normal server client: acts as the signed-in user, so Row Level Security
 * still applies. It reads the user's session from the request's cookies and
 * writes refreshed or cleared sessions back as cookies on the response.
 *
 * Session cookies are forced to HttpOnly, so page scripts cannot read them.
 * That works because the browser never holds the session: signing in, signing
 * up and signing out all happen in server functions (src/lib/auth/session.ts).
 *
 * With no session cookie it acts as a logged-out visitor (the anon role), which
 * the policies allow to read nothing. Uses the public anon key, never the
 * service-role key.
 */
export const createServerSupabaseClient = createServerOnlyFn(() => {
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!anonKey) throw new Error(`Missing VITE_SUPABASE_ANON_KEY. ${CHECKLIST}`)

  return createServerClient<Database>(readUrl(), anonKey, {
    cookies: {
      getAll() {
        return Object.entries(getCookies()).map(([name, value]) => ({ name, value }))
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          setCookie(name, value, {
            ...options,
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
          })
        }
      },
    },
  })
})

/**
 * The elevated client: uses the service-role key and BYPASSES Row Level
 * Security. For admin or maintenance jobs only. Nothing in this sprint uses it
 * (docs/data-model/property-listings-schema.md, section 5). Do not use it for a
 * sponsor's normal reads and writes.
 */
export const createAdminSupabaseClient = createServerOnlyFn(() => {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceRoleKey) throw new Error(`Missing SUPABASE_SERVICE_ROLE_KEY. ${CHECKLIST}`)

  return createClient<Database>(readUrl(), serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
})
