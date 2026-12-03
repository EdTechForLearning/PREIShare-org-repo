// Session helpers. Every function here is a server function: its body runs
// only on the server, using the server Supabase client from ../supabase/server
// (the anon key plus the user's cookie session, so Row Level Security applies).
// The browser calls them like normal async functions and never holds the
// session or a Supabase key.
//
// Return values travel to the browser, so they carry only a small user object.
// Access and refresh tokens are never returned.
import { createServerFn } from '@tanstack/react-start'
import { createServerSupabaseClient } from '../supabase/server'

export type SessionUser = {
  id: string
  email: string | null
}

export type SessionInfo = {
  user: SessionUser
  /** Unix time (seconds) when the current access token expires, if known. */
  expiresAt: number | null
}

export type AuthResult = { ok: true } | { ok: false; error: string }
export type SignUpResult =
  | { ok: true; needsEmailConfirmation: boolean }
  | { ok: false; error: string }

type Credentials = { email: string; password: string }

function readCredentials(data: unknown, minPasswordLength: number): Credentials {
  const raw = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>
  const email = typeof raw.email === 'string' ? raw.email.trim() : ''
  const password = typeof raw.password === 'string' ? raw.password : ''

  if (!email || !email.includes('@') || email.length > 254) {
    throw new Error('Enter a valid email address.')
  }
  if (password.length < minPasswordLength || password.length > 72) {
    throw new Error(
      minPasswordLength > 1
        ? `Use a password of at least ${minPasswordLength} characters.`
        : 'Enter your password.',
    )
  }
  return { email, password }
}

/**
 * The signed-in user, or null. Asks Supabase to verify the session, which is
 * the check to use for protecting pages. (A bare cookie read is not verified.)
 */
export const getUser = createServerFn({ method: 'GET' }).handler(
  async (): Promise<SessionUser | null> => {
    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) return null
    return { id: data.user.id, email: data.user.email ?? null }
  },
)

/** The verified user plus when their session expires, or null when signed out. */
export const getSession = createServerFn({ method: 'GET' }).handler(
  async (): Promise<SessionInfo | null> => {
    const supabase = createServerSupabaseClient()
    const { data: userData, error } = await supabase.auth.getUser()
    if (error || !userData.user) return null

    const { data: sessionData } = await supabase.auth.getSession()
    return {
      user: { id: userData.user.id, email: userData.user.email ?? null },
      expiresAt: sessionData.session?.expires_at ?? null,
    }
  },
)

/** Sign in with email and password. On success the session cookie is set. */
export const signIn = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => readCredentials(data, 1))
  .handler(async ({ data }): Promise<AuthResult> => {
    const supabase = createServerSupabaseClient()
    const { error } = await supabase.auth.signInWithPassword(data)
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  })

/**
 * Create a sponsor account. If the project requires email confirmation there is
 * no session yet, and the sponsor must confirm by email before signing in.
 */
export const signUp = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => readCredentials(data, 8))
  .handler(async ({ data }): Promise<SignUpResult> => {
    const supabase = createServerSupabaseClient()
    const { data: result, error } = await supabase.auth.signUp(data)
    if (error) return { ok: false, error: error.message }
    return { ok: true, needsEmailConfirmation: result.session === null }
  })

/** End this device's session and clear the session cookie. */
export const signOut = createServerFn({ method: 'POST' }).handler(
  async (): Promise<AuthResult> => {
    const supabase = createServerSupabaseClient()
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  },
)
