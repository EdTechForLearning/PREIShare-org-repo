// SERVER-ONLY. Never import this file from a component, a route's component,
// or anything else the browser loads. Both functions are wrapped in
// createServerOnlyFn, so calling them in the browser throws instead of running.
//
// Env is read when a function is called, never at module load, and each
// function builds its own client. There is no shared client that mixes keys.
import { createClient } from '@supabase/supabase-js'
import { createServerOnlyFn } from '@tanstack/react-start'
import type { Database } from './types'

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
 * still applies. Pass the user's access token from their session. Without a
 * token it acts as a logged-out visitor (the anon role), which the policies
 * allow to read nothing.
 *
 * Uses the public anon key, never the service-role key.
 */
export const createServerSupabaseClient = createServerOnlyFn(
  (accessToken?: string) => {
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
    if (!anonKey) throw new Error(`Missing VITE_SUPABASE_ANON_KEY. ${CHECKLIST}`)

    return createClient<Database>(readUrl(), anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {},
    })
  },
)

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
