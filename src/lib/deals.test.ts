import { describe, expect, it } from 'vitest'
import {
  sampleArchivedListing,
  sampleDraftListing,
  sampleSoldListing,
  sampleUnderOfferListing,
  samplePublishedListing,
} from '../fixtures/sample-investor-listings'
import { isOpenDeal } from './deals'

describe('isOpenDeal', () => {
  it('is true for published and under-offer listings', () => {
    expect(isOpenDeal(samplePublishedListing)).toBe(true)
    expect(isOpenDeal(sampleUnderOfferListing)).toBe(true)
  })

  it('is false for draft, sold and archived listings', () => {
    expect(isOpenDeal(sampleDraftListing)).toBe(false)
    expect(isOpenDeal(sampleSoldListing)).toBe(false)
    expect(isOpenDeal(sampleArchivedListing)).toBe(false)
  })
})
