import assert from 'node:assert/strict'
import test from 'node:test'
import { hasBlockingDraftClaims, hasUnconfirmedUnsourcedClaims, reconcileDraftClaims } from '../lib/inbox/claim-freshness.mjs'

const now = new Date('2026-11-29T12:00:00.000Z')
const claim = (overrides = {}) => ({
  id: 'claim-1',
  claim_status: 'sourced',
  source_table: 'products',
  source_id: 'product-1',
  ...overrides,
})

test('claim freshness preserves a claim whose source revision is current', () => {
  const result = reconcileDraftClaims([claim()], [{ source_table: 'products', source_id: 'product-1', freshness_status: 'current_at_approval' }], now)
  assert.equal(result[0].claim_status, 'sourced')
  assert.equal(result[0].checked_at, now.toISOString())
  assert.equal(hasBlockingDraftClaims(result), false)
})

test('claim freshness blocks a changed or removed source', () => {
  const result = reconcileDraftClaims([claim()], [{ source_table: 'products', source_id: 'product-1', freshness_status: 'stale' }], now)
  assert.equal(result[0].claim_status, 'stale')
  assert.equal(hasBlockingDraftClaims(result), true)
  assert.equal(reconcileDraftClaims([claim()], [], now)[0].claim_status, 'stale')
})

test('expired offer claims are distinguished from other stale sources', () => {
  const offerClaim = claim({ source_table: 'approved_offers', source_id: 'offer-1' })
  const result = reconcileDraftClaims([offerClaim], [{
    source_table: 'approved_offers', source_id: 'offer-1', freshness_status: 'stale', end_date: '2026-11-28T23:59:59.000Z',
  }], now)
  assert.equal(result[0].claim_status, 'expired')
  assert.equal(hasBlockingDraftClaims(result), true)
})

test('owner confirmation only clears the unsourced claim review gate', () => {
  const unsourced = [claim({ claim_status: 'unsourced' })]
  assert.equal(hasUnconfirmedUnsourcedClaims(unsourced, false), true)
  assert.equal(hasUnconfirmedUnsourcedClaims(unsourced, true), false)
  assert.equal(hasUnconfirmedUnsourcedClaims([claim({ claim_status: 'stale' })], true), false)
  assert.equal(hasUnconfirmedUnsourcedClaims([claim({ value_check_status: 'manual_review' })], false), true)
  assert.equal(hasBlockingDraftClaims([claim({ value_check_status: 'mismatch' })]), true)
})
