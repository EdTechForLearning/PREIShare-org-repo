// One-off local script: loads the ten fake sample listings into Supabase, each with a
// real embedding. Run it from the repo root (Node 24 runs TypeScript directly):
//
//   node --env-file=.env.local scripts/seed-property-embeddings.ts
//   node scripts/seed-property-embeddings.ts --check     (only checks the JSON, needs no keys)
//
// What it needs, all read from the environment (put them in the git-ignored .env.local):
//   SUPABASE_URL (or VITE_SUPABASE_URL)  the project address, not secret
//   SUPABASE_SERVICE_ROLE_KEY            SECRET. Bypasses Row Level Security. Used here only to
//                                        load demo data from your own computer. Never deploy it.
//   SEED_OWNER_EMAIL                     sign-in email of the demo sponsor who will own the rows
//                                        (sign up in the app first)
//   EMBEDDING_API_KEY                    SECRET. The embedding service key (read by generate.ts)
//   EMBEDDING_MODEL                      optional
//
// Safe to run again: every sample has a fixed id, so a second run updates the same ten rows
// instead of adding more. It stops without writing if one of those ids already belongs to a
// different user. Re-running calls the embedding service again for all ten (a fraction of a cent).
//
// Design: docs/embedding-data-model.md. Columns: supabase/migrations/20250315000000_*.sql.
import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { generatePropertyEmbedding } from '../src/lib/embeddings/generate.ts'
import { EMBEDDING_DIMENSIONS } from '../src/lib/embeddings/types.ts'
import type { Database } from '../src/lib/supabase/types.ts'

type Insert = Database['public']['Tables']['property_listings']['Insert']

// One sample as it appears in data/sample-properties.json: an insert row without the fields
// the script fills in itself.
type Sample = Omit<Insert, 'owner_id' | 'embedding' | 'embedding_model'> & {
  id: string
  summary: string
}

// Must match the check rule in the first migration.
const PROPERTY_TYPES = ['multifamily', 'office', 'retail', 'industrial', 'mixed_use', 'land']
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATA_FILE = new URL('../data/sample-properties.json', import.meta.url)

// Stopping is done by throwing, and the exit code is set at the very end. Calling
// process.exit() while a network connection is still closing prints a harmless but
// alarming "Assertion failed" line on Windows.
class Stop extends Error {}

function die(message: string): never {
  throw new Stop(message)
}

/** Reads the JSON and returns the samples, or exits listing every problem found. */
async function loadSamples(): Promise<Sample[]> {
  let parsed: unknown
  try {
    parsed = JSON.parse(await readFile(DATA_FILE, 'utf8'))
  } catch (err) {
    return die(`could not read data/sample-properties.json (${(err as Error).message}).`)
  }
  const list = (parsed as { properties?: unknown })?.properties
  if (!Array.isArray(list) || list.length === 0) {
    return die('data/sample-properties.json needs a non-empty "properties" array.')
  }

  const problems: string[] = []
  const seen = new Set<string>()
  list.forEach((item: Record<string, unknown>, i) => {
    const where = `properties[${i}]`
    const text = (key: string) => typeof item?.[key] === 'string' && (item[key] as string).trim() !== ''
    if (typeof item?.id !== 'string' || !UUID.test(item.id)) problems.push(`${where}: id must be a UUID`)
    else if (seen.has(item.id)) problems.push(`${where}: duplicate id ${item.id}`)
    else seen.add(item.id)
    for (const key of ['title', 'summary', 'street', 'city']) {
      if (!text(key)) problems.push(`${where}: ${key} must be non-empty text`)
    }
    if (!PROPERTY_TYPES.includes(item?.property_type as string)) {
      problems.push(`${where}: property_type must be one of ${PROPERTY_TYPES.join(', ')}`)
    }
    for (const key of Object.keys(item ?? {})) {
      if (key === 'owner_id' || key === 'embedding' || key === 'embedding_model') {
        problems.push(`${where}: remove "${key}", the script sets it`)
      }
    }
  })
  if (problems.length > 0) return die(`the sample data has problems:\n  - ${problems.join('\n  - ')}`)
  return list as Sample[]
}

async function main() {
  const samples = await loadSamples()
  console.log(`Sample file OK: ${samples.length} listings.`)
  if (process.argv.includes('--check')) return

  // Check every setting first, so nothing is half-done because of a missing one.
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const ownerEmail = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase()
  const missing = [
    !url && 'SUPABASE_URL',
    !serviceKey && 'SUPABASE_SERVICE_ROLE_KEY',
    !ownerEmail && 'SEED_OWNER_EMAIL',
    !process.env.EMBEDDING_API_KEY?.trim() && 'EMBEDDING_API_KEY',
  ].filter(Boolean)
  if (missing.length > 0 || !url || !serviceKey || !ownerEmail) {
    return die(`missing environment variable(s): ${missing.join(', ')}. Add them to .env.local (see .env.example).`)
  }

  const supabase = createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Find the demo sponsor's user id from their email.
  let ownerId: string | undefined
  for (let page = 1; !ownerId; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 })
    if (error) return die(`could not look up users: ${error.message}`)
    ownerId = data.users.find((u) => u.email?.toLowerCase() === ownerEmail)?.id
    if (data.users.length < 200) break
  }
  if (!ownerId) return die(`no user with the email in SEED_OWNER_EMAIL. Sign up in the app first.`)

  // Safety: never take over a row that belongs to someone else.
  const ids = samples.map((s) => s.id)
  const { data: existing, error: existingError } = await supabase
    .from('property_listings')
    .select('id, owner_id')
    .in('id', ids)
  if (existingError) return die(`could not check existing rows: ${existingError.message}`)
  const foreign = (existing ?? []).filter((r) => r.owner_id !== ownerId)
  if (foreign.length > 0) {
    return die(`these sample ids already belong to another user, nothing was written: ${foreign.map((r) => r.id).join(', ')}`)
  }

  let failed = 0
  for (const sample of samples) {
    const result = await generatePropertyEmbedding({ title: sample.title, summary: sample.summary })
    if (!result.ok) {
      console.error(`FAILED ${sample.id}: ${result.code}: ${result.message}`)
      // These two would fail for every listing, so stop instead of trying all ten.
      if (result.code === 'MISSING_API_KEY' || result.code === 'DIMENSION_MISMATCH') {
        return die(`${result.code}. Fix it and run again. Rows written so far are kept.`)
      }
      failed++
      continue
    }
    // generate.ts already checks the size. This is a second guard right before the write.
    if (result.embedding.length !== EMBEDDING_DIMENSIONS) {
      return die(`${sample.id}: got ${result.embedding.length} numbers, the column holds ${EMBEDDING_DIMENSIONS}.`)
    }

    const { error } = await supabase.from('property_listings').upsert(
      {
        ...sample,
        owner_id: ownerId,
        // pgvector accepts the text form "[0.1,0.2,...]". The model name is written in the
        // same statement because the table rejects one without the other.
        embedding: JSON.stringify(result.embedding),
        embedding_model: result.model,
      },
      { onConflict: 'id' },
    )
    if (error) {
      console.error(`FAILED ${sample.id}: could not save (${error.message})`)
      failed++
      continue
    }
    console.log(`Seeded ${sample.id} embedding length ${result.embedding.length} (${result.model})  ${sample.title}`)
  }

  // Count what is really in the table now, without reading the vectors back.
  const { count, error: countError } = await supabase
    .from('property_listings')
    .select('id', { count: 'exact', head: true })
    .in('id', ids)
    .not('embedding', 'is', null)
  if (countError) console.error(`Could not count the saved rows: ${countError.message}`)
  else console.log(`\n${count} of ${samples.length} sample listings now have an embedding.`)

  if (failed > 0 || count !== samples.length) {
    die(`${failed} listing(s) failed. Run the script again once the cause is fixed.`)
  }
}

main().catch((err) => {
  if (err instanceof Stop) console.error(`\nSTOPPED: ${err.message}`)
  else console.error(err)
  process.exitCode = 1
})
