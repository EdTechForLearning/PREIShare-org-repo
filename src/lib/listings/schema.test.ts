import { describe, expect, it } from 'vitest'
import { parseCreateListing, parseUpdateListing } from './schema'

const validInput = {
  title: '  Lakeside duplex  ',
  property_type: 'multifamily',
  street: '12 Shore Road',
  city: 'Burlington',
}

const someId = '123e4567-e89b-42d3-a456-426614174000'

describe('parseCreateListing', () => {
  it('accepts the required fields, trims text and fills defaults', () => {
    const result = parseCreateListing(validInput)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.title).toBe('Lakeside duplex')
    expect(result.data.country).toBe('US')
    expect(result.data.currency).toBe('USD')
    expect(result.data.status).toBe('draft')
    expect(result.data.summary).toBeNull()
    expect(result.data.asking_price).toBeNull()
  })

  it('reports each missing required field and never throws', () => {
    const result = parseCreateListing({})
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(Object.keys(result.fieldErrors).sort()).toEqual(
      ['city', 'property_type', 'street', 'title'].sort(),
    )
  })

  it('returns field errors instead of throwing on non-object input', () => {
    expect(parseCreateListing(null).ok).toBe(false)
    expect(parseCreateListing('nope').ok).toBe(false)
    expect(parseCreateListing([]).ok).toBe(false)
  })

  it('ignores owner_id, id and timestamps if they are sent', () => {
    const result = parseCreateListing({
      ...validInput,
      owner_id: 'someone-else',
      id: someId,
      created_at: '2020-01-01',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data).not.toHaveProperty('owner_id')
    expect(result.data).not.toHaveProperty('id')
    expect(result.data).not.toHaveProperty('created_at')
  })

  it('rejects a property type, currency or status that is not allowed', () => {
    const result = parseCreateListing({
      ...validInput,
      property_type: 'castle',
      currency: 'JPY',
      status: 'sold-out',
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.fieldErrors.property_type).toBeDefined()
    expect(result.fieldErrors.currency).toBeDefined()
    expect(result.fieldErrors.status).toBeDefined()
  })

  it('accepts a price typed as text and rejects bad prices', () => {
    const ok = parseCreateListing({ ...validInput, asking_price: '125000.50' })
    expect(ok.ok && ok.data.asking_price).toBe(125000.5)

    for (const bad of ['abc', -1, 10.123, 1e15]) {
      const result = parseCreateListing({ ...validInput, asking_price: bad })
      expect(result.ok).toBe(false)
    }
  })

  it('treats a blank price as no price yet', () => {
    const result = parseCreateListing({ ...validInput, asking_price: '   ' })
    expect(result.ok && result.data.asking_price).toBeNull()
  })

  it('rejects a title over 200 characters', () => {
    const result = parseCreateListing({ ...validInput, title: 'x'.repeat(201) })
    expect(result.ok).toBe(false)
  })
})

describe('parseUpdateListing', () => {
  it('needs a valid id', () => {
    const result = parseUpdateListing({ id: 'not-a-uuid', title: 'New title' })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.fieldErrors.id).toBeDefined()
  })

  it('returns only the fields that were sent', () => {
    const result = parseUpdateListing({ id: someId, city: ' Montpelier ' })
    expect(result).toEqual({ ok: true, data: { city: 'Montpelier', id: someId } })
  })

  it('refuses to blank a required field but clears an optional one', () => {
    const blankTitle = parseUpdateListing({ id: someId, title: '  ' })
    expect(blankTitle.ok).toBe(false)

    const clearSummary = parseUpdateListing({ id: someId, summary: '' })
    expect(clearSummary.ok && clearSummary.data.summary).toBeNull()
  })

  it('says there is nothing to save when only the id is sent', () => {
    const result = parseUpdateListing({ id: someId })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toBe('No changes to save.')
  })

  it('never accepts owner_id', () => {
    const result = parseUpdateListing({ id: someId, owner_id: 'someone-else', city: 'Rutland' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data).not.toHaveProperty('owner_id')
  })
})
