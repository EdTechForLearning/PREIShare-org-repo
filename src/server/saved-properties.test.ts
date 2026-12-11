import { describe, expect, it } from 'vitest'
import { savedRowBelongsToUser } from './saved-properties'

// Fake ids only. The helper compares two values and never touches a database, so no
// account, key or network is needed. It must agree with the database rule
// user_id = auth.uid(); it does not replace Row Level Security.
const INVESTOR_A = 'aaaaaaaa-0000-4000-8000-000000000001'
const INVESTOR_B = 'bbbbbbbb-0000-4000-8000-000000000002'

describe('savedRowBelongsToUser', () => {
  it('is true when the row and the signed-in investor have the same id', () => {
    expect(savedRowBelongsToUser(INVESTOR_A, INVESTOR_A)).toBe(true)
  })

  it('is false when another investor is signed in', () => {
    expect(savedRowBelongsToUser(INVESTOR_A, INVESTOR_B)).toBe(false)
    expect(savedRowBelongsToUser(INVESTOR_B, INVESTOR_A)).toBe(false)
  })

  it('is false when nobody is signed in', () => {
    expect(savedRowBelongsToUser(INVESTOR_A, null)).toBe(false)
    expect(savedRowBelongsToUser(INVESTOR_A, undefined)).toBe(false)
    expect(savedRowBelongsToUser(INVESTOR_A, '')).toBe(false)
  })

  it('is false when the row has no owner id', () => {
    expect(savedRowBelongsToUser(null, INVESTOR_A)).toBe(false)
    expect(savedRowBelongsToUser(undefined, INVESTOR_A)).toBe(false)
    expect(savedRowBelongsToUser('', INVESTOR_A)).toBe(false)
  })

  it('does not treat two missing ids as a match', () => {
    expect(savedRowBelongsToUser(null, null)).toBe(false)
    expect(savedRowBelongsToUser('', '')).toBe(false)
    expect(savedRowBelongsToUser(undefined, undefined)).toBe(false)
  })

  it('compares ids exactly, with no trimming or case folding', () => {
    expect(savedRowBelongsToUser(INVESTOR_A, ` ${INVESTOR_A}`)).toBe(false)
    expect(savedRowBelongsToUser(INVESTOR_A, INVESTOR_A.toUpperCase())).toBe(false)
  })
})
