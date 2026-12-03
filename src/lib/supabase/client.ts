// BROWSER-SAFE. Reads only the two public variables from .env.example:
// VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. The anon key is public by
// design; it is safe only because Row Level Security protects the data.
//
// Never read SUPABASE_SERVICE_ROLE_KEY here, and never import ./server from
// this file or from anything the browser loads.
import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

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
