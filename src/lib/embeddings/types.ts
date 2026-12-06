// Types for generating property embeddings.
// Design: docs/embedding-data-model.md. Storage: the `embedding` and
// `embedding_model` columns on public.property_listings.
//
// This file holds only types and one constant, so it is safe to import anywhere.

/**
 * Length of every embedding vector. It must equal the size in the database
 * column `extensions.vector(1536)`. If the model changes to one with another
 * output size, change this number, the migration and the docs in one pass.
 */
export const EMBEDDING_DIMENSIONS = 1536

/**
 * The listing fields that are embedded, named as the table columns are.
 * Nothing else (price, type, city, street address, ids) is part of the input.
 */
export type PropertyEmbeddingInput = {
  title: string
  summary?: string | null
}

/** Why generating an embedding can fail. Callers branch on this, not on message text. */
export type EmbeddingErrorCode =
  | 'EMPTY_INPUT' //        title and summary are both blank: nothing to embed
  | 'MISSING_API_KEY' //    EMBEDDING_API_KEY is not set on the server
  | 'PROVIDER_ERROR' //     the embedding service failed, timed out or answered oddly
  | 'DIMENSION_MISMATCH' // the vector is not EMBEDDING_DIMENSIONS numbers long

export type EmbeddingSuccess = {
  ok: true
  /** Exactly EMBEDDING_DIMENSIONS finite numbers. */
  embedding: number[]
  /** Model name to store in `embedding_model`, together with `embedding`. */
  model: string
}

export type EmbeddingFailure = {
  ok: false
  code: EmbeddingErrorCode
  /** Safe to log. Never contains the API key or the listing text. */
  message: string
}

export type EmbeddingResult = EmbeddingSuccess | EmbeddingFailure
