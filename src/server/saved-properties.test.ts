import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { savedRowBelongsToUser } from './saved-properties'

describe('savedRowBelongsToUser', () => {
  it('returns true when investor IDs match', () => {
    assert.equal(
      savedRowBelongsToUser('investor-123', 'investor-123'),
      true
    )
  })

  it('returns false when investor IDs differ', () => {
    assert.equal(
      savedRowBelongsToUser('investor-123', 'investor-456'),
      false
    )
  })

  it('returns false when the signed-in user ID is missing', () => {
    assert.equal(savedRowBelongsToUser('investor-123', null), false)
    assert.equal(savedRowBelongsToUser('investor-123', undefined), false)
  })

  it('returns false when the signed-in user ID is empty', () => {
    assert.equal(savedRowBelongsToUser('investor-123', ''), false)
  })

  it('returns false when the saved-row owner ID is missing', () => {
    assert.equal(savedRowBelongsToUser(null, 'investor-123'), false)
    assert.equal(savedRowBelongsToUser(undefined, 'investor-123'), false)
  })

  it('returns false when the saved-row owner ID is empty', () => {
    assert.equal(savedRowBelongsToUser('', 'investor-123'), false)
  })
})
