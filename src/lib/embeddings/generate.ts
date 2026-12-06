// Server-only: builds the text for a listing and asks an embedding service for its vector.
// Design: docs/embedding-data-model.md (section 6 is the text recipe).
//
// The marker import makes the build fail if client code ever imports this file,
// so the API key can never end up in the browser bundle.
import '@tanstack/react-start/server-only'

import { EMBEDDING_DIMENSIONS } from './types.ts'
import type {
  EmbeddingFailure,
  EmbeddingResult,
  PropertyEmbeddingInput,
} from './types.ts'

// Vendor choice (not yet confirmed by the team): an OpenAI-style embeddings
// endpoint. The default model outputs 1536 numbers, matching the database column.
const EMBEDDINGS_URL = 'https://api.openai.com/v1/embeddings'
const DEFAULT_MODEL = 'text-embedding-3-small'
const TIMEOUT_MS = 15_000

function fail(code: EmbeddingFailure['code'], message: string): EmbeddingFailure {
  return { ok: false, code, message }
}

/**
 * The exact string that is embedded: title, a blank line, then summary.
 * If the summary is empty or null, just the title. Never writes "null".
 * Returns '' when there is nothing to embed.
 */
export function buildEmbeddingText(input: PropertyEmbeddingInput): string {
  const title = (input.title ?? '').trim()
  const summary = (input.summary ?? '').trim()
  return [title, summary].filter((part) => part !== '').join('\n\n')
}

/** True only for an array of exactly EMBEDDING_DIMENSIONS finite numbers. */
export function assertEmbeddingDimension(vector: unknown): vector is number[] {
  return (
    Array.isArray(vector) &&
    vector.length === EMBEDDING_DIMENSIONS &&
    vector.every((n) => typeof n === 'number' && Number.isFinite(n))
  )
}

/**
 * Generate the embedding for one listing. Never throws: every failure comes back
 * as { ok: false, code, message }. Credentials come only from the environment:
 *   EMBEDDING_API_KEY  (required, secret)
 *   EMBEDDING_MODEL    (optional, not secret)
 * They are read inside the function, per call, never at module scope.
 */
export async function generatePropertyEmbedding(
  input: PropertyEmbeddingInput,
): Promise<EmbeddingResult> {
  const text = buildEmbeddingText(input)
  if (text === '') {
    return fail('EMPTY_INPUT', 'Nothing to embed: the title and summary are both empty.')
  }

  const apiKey = process.env.EMBEDDING_API_KEY?.trim()
  if (!apiKey) {
    return fail('MISSING_API_KEY', 'EMBEDDING_API_KEY is not set on the server.')
  }
  const model = process.env.EMBEDDING_MODEL?.trim() || DEFAULT_MODEL

  let response: Response
  try {
    response = await fetch(EMBEDDINGS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, input: text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    // Network failure or timeout. The error text is not passed on.
    return fail('PROVIDER_ERROR', 'The embedding service could not be reached.')
  }

  if (!response.ok) {
    // The body is never copied into the message. Only a short machine code such as
    // "insufficient_quota" is kept, and only if it looks like one, so nothing else
    // (a key echo, listing text) can leak through.
    let reason = ''
    try {
      const err = ((await response.json()) as { error?: { code?: unknown; type?: unknown } })?.error
      const code = typeof err?.code === 'string' ? err.code : err?.type
      if (typeof code === 'string' && /^[a-z0-9_]{1,40}$/.test(code)) reason = ` (${code})`
    } catch {
      // Not JSON: status only.
    }
    return fail('PROVIDER_ERROR', `The embedding service returned HTTP ${response.status}${reason}.`)
  }

  let vector: unknown
  try {
    const body = (await response.json()) as { data?: Array<{ embedding?: unknown }> }
    vector = body?.data?.[0]?.embedding
  } catch {
    return fail('PROVIDER_ERROR', 'The embedding service sent an unreadable response.')
  }

  if (vector === undefined) {
    return fail('PROVIDER_ERROR', 'The embedding service response had no embedding.')
  }
  if (!assertEmbeddingDimension(vector)) {
    const got = Array.isArray(vector) ? vector.length : 'not a list'
    return fail(
      'DIMENSION_MISMATCH',
      `Expected ${EMBEDDING_DIMENSIONS} numbers from model "${model}", got ${got}.`,
    )
  }

  return { ok: true, embedding: vector, model }
}
