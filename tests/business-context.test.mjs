import assert from 'node:assert/strict'
import test from 'node:test'
import { formatGroundedBusinessContext } from '../lib/ai/business-context.ts'

test('business context serializes only approved fields and approved offers', () => {
  const context = JSON.parse(formatGroundedBusinessContext({
    profile: {
      id: 'profile-1',
      updated_at: '2026-12-01T00:00:00.000Z',
      business_name: 'Boga',
      country: 'Tunisia',
      phone: '+216 22 123 456',
      email: 'private@example.tn',
      street_address: '12 Rue Example, Tunis',
      customer_notes: 'Customer order #ORDER-999',
    },
    products: [{
      id: 'product-1',
      name: 'Bex',
      price: 200,
      currency: 'TND',
      stock_count: 4,
      supplier_phone: '+216 20 111 222',
      internal_notes: 'Do not include this private field',
    }],
    offers: [
      { id: 'offer-approved', name: 'Weekend sale', discount: '20% off', start_date: '2026-11-01T00:00:00Z', end_date: '2026-11-30T23:59:59Z', is_approved: true },
      { id: 'offer-pending', name: 'private@example.tn', discount: '99% off', start_date: '2026-11-01T00:00:00Z', end_date: '2026-11-30T23:59:59Z', is_approved: false },
    ],
    now: new Date('2026-11-15T12:00:00.000Z'),
  }))
  const serialized = JSON.stringify(context)

  assert.equal(context.profile.fields.business_name, 'Boga')
  assert.equal(context.profile.source_id, 'profile-1')
  assert.equal(context.products[0].price, 200)
  assert.equal(context.products[0].id, 'product-1')
  assert.deepEqual(context.offers.map((offer) => offer.id), ['offer-approved'])
  assert.equal(serialized.includes('source_updated_at'), false)
  for (const forbiddenValue of ['+216 22 123 456', 'private@example.tn', '12 Rue Example', 'ORDER-999', 'supplier_phone', 'internal_notes', 'offer-pending']) {
    assert.equal(serialized.includes(forbiddenValue), false)
  }
})

test('post context omits internal source labels and record IDs while keeping useful facts', () => {
  const context = JSON.parse(formatGroundedBusinessContext({
    profile: { id: 'profile-1', business_name: 'Boga', country: 'Tunisia', updated_at: '2026-12-01T00:00:00Z' },
    products: [{ id: 'product-1', name: 'Bex', price: 200, updated_at: '2026-12-01T00:00:00Z' }],
    offers: [{ id: 'offer-1', name: 'Winter promotion', discount: '20%', start_date: '2026-12-01', end_date: '2026-12-31', is_approved: true, updated_at: '2026-12-01T00:00:00Z' }],
    includeSourceRefs: false,
    now: new Date('2026-12-10T00:00:00Z'),
  }))
  const serialized = JSON.stringify(context)

  assert.equal(context.profile.fields.business_name, 'Boga')
  assert.equal(context.products[0].name, 'Bex')
  assert.equal(context.offers[0].active_at_generation, true)
  for (const internalValue of ['profile-1', 'product-1', 'offer-1', 'source_updated_at', 'business_profiles', 'product_catalog', 'approved_offers']) {
    assert.equal(serialized.includes(internalValue), false)
  }
})
