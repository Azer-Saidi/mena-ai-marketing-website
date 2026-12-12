import assert from 'node:assert/strict'
import test from 'node:test'
import { completeOfferEndDateClaims, verifyClaimValue, verifyReplyClaimValues } from '../lib/ai/claim-value-check.mjs'
import { claimValueEvalCases } from './fixtures/claim-value-eval-cases.mjs'

const products = [
  { id: 'p1', price: 200, currency: 'TND', stock_count: 4 },
  { id: 'p2', price: 9.5, currency: 'SAR', stock_count: 0 },
]
const offers = [{ id: 'o1', discount: '20% off', start_date: '2026-11-01T00:00:00Z', end_date: '2026-11-30T23:59:59Z' }]

test('price value check requires exact amount and currency from the linked product', () => {
  const claim = { text: 'The price is 200 TND.', status: 'sourced', type: 'price', source_table: 'products', source_id: 'p1', asserted_value: '200 TND' }
  assert.deepEqual(verifyClaimValue(claim, { products }), { value_check_status: 'verified', source_status: 'sourced' })
  assert.equal(verifyClaimValue({ ...claim, asserted_value: '250 TND' }, { products }).value_check_status, 'mismatch')
  assert.equal(verifyClaimValue({ ...claim, asserted_value: '200 SAR' }, { products }).value_check_status, 'mismatch')
  assert.equal(verifyClaimValue({ ...claim, text: 'The price is 250 TND.' }, { products }).value_check_status, 'mismatch')
  assert.equal(verifyClaimValue({ ...claim, text: 'Le prix est 200 dinars tunisiens.' }, { products }).value_check_status, 'verified')
  assert.equal(verifyClaimValue({ ...claim, text: 'السعر ٢٠٠ دينار.' }, { products }).value_check_status, 'verified')
})

test('stock and offer value checks compare against owner-supplied source fields', () => {
  assert.equal(verifyClaimValue({ text: 'We have this in stock.', status: 'sourced', type: 'stock', source_table: 'products', source_id: 'p1', asserted_value: 'in_stock' }, { products }).value_check_status, 'verified')
  assert.equal(verifyClaimValue({ text: 'We have 5 items in stock.', status: 'sourced', type: 'stock', source_table: 'products', source_id: 'p1', asserted_value: 'in_stock' }, { products }).value_check_status, 'mismatch')
  assert.equal(verifyClaimValue({ text: 'This product is available.', status: 'sourced', type: 'stock', source_table: 'products', source_id: 'p2', asserted_value: 'in_stock' }, { products }).value_check_status, 'mismatch')
  assert.equal(verifyClaimValue({ text: 'Bex is in stock.', status: 'sourced', type: 'stock', source_table: 'products', source_id: 'p1', asserted_value: 'in_stock' }, { products, reply: '\u0648\u0647\u0648 \u064a\u062a\u0648\u0641\u0631 \u0641\u064a \u0627\u0644\u0645\u062e\u0632\u0648\u0646.' }).value_check_status, 'verified')
  assert.equal(verifyClaimValue({ text: 'Enjoy 20% off.', status: 'sourced', type: 'discount', source_table: 'approved_offers', source_id: 'o1', asserted_value: '20% OFF' }, { offers }).value_check_status, 'verified')
  assert.equal(verifyClaimValue({ text: 'Enjoy 30% off.', status: 'sourced', type: 'discount', source_table: 'approved_offers', source_id: 'o1', asserted_value: '30% off' }, { offers }).value_check_status, 'mismatch')
  assert.equal(verifyClaimValue({ text: 'Offer ends 2026-11-30.', status: 'sourced', type: 'date', source_table: 'approved_offers', source_id: 'o1', asserted_value: '2026-11-30' }, { offers }).value_check_status, 'verified')
  assert.equal(verifyClaimValue({ text: 'Offer ends 2026-12-01.', status: 'sourced', type: 'date', source_table: 'approved_offers', source_id: 'o1', asserted_value: '2026-12-01' }, { offers }).value_check_status, 'mismatch')
  assert.equal(verifyClaimValue({ text: 'The item is 200 TND.', status: 'sourced', type: 'price', source_table: 'products', source_id: 'p1', asserted_value: '200 TND plus delivery' }, { products }).value_check_status, 'manual_review')
})

test('French stock negation and localized offer dates are verified from the reply', () => {
  const frenchStock = {
    status: 'sourced', type: 'stock', source_table: 'products', source_id: 'p2', asserted_value: 'out_of_stock',
  }
  assert.equal(verifyClaimValue(frenchStock, {
    products,
    language: 'fr',
    reply: "Le produit Bex n'est pas disponible pour le moment.",
  }).value_check_status, 'verified')
  assert.equal(verifyClaimValue(frenchStock, {
    products,
    language: 'fr',
    reply: "Non, le Bex n'est pas en stock pour le moment.",
  }).value_check_status, 'verified')

  const offerDate = {
    status: 'sourced', type: 'date', source_table: 'approved_offers', source_id: 'o1', asserted_value: '2026-11-30',
  }
  assert.equal(verifyClaimValue(offerDate, {
    offers,
    language: 'fr',
    reply: 'Cette offre se termine le 30 novembre 2026.',
  }).value_check_status, 'verified')
  assert.equal(verifyClaimValue(offerDate, {
    offers,
    language: 'ar',
    reply: '\u064a\u0646\u062a\u0647\u064a \u0627\u0644\u0639\u0631\u0636 \u0641\u064a 30 \u0646\u0648\u0641\u0645\u0628\u0631 2026.',
  }).value_check_status, 'verified')
})

test('missing offer expiry claims are completed only when the reply states the approved date', () => {
  const draft = { text: 'نعم، هناك تخفيض حتى 30 نوفمبر 2026.', claims: [] }
  const completed = completeOfferEndDateClaims(draft, [
    { id: 'o1', end_date: '2026-11-30T23:59:59Z' },
  ], 'ar')
  assert.equal(completed.addedClaims.length, 1)
  assert.equal(completed.claims[0].type, 'date')
  assert.equal(completed.claims[0].asserted_value, '2026-11-30')
  assert.equal(completed.claims[0].source_id, 'o1')

  const withoutDate = completeOfferEndDateClaims({ text: 'نعم، هناك تخفيض 20%.', claims: [] }, [
    { id: 'o1', end_date: '2026-11-30T23:59:59Z' },
  ], 'ar')
  assert.equal(withoutDate.addedClaims.length, 0)
})

test('unsupported fact types stay in manual review and unsourced claims are not falsely verified', () => {
  const delivery = { status: 'sourced', type: 'delivery', source_table: 'business_profiles', source_id: 'bp1', asserted_value: 'free' }
  assert.equal(verifyClaimValue(delivery, {}).value_check_status, 'manual_review')
  const unsourced = { ...delivery, status: 'unsourced', source_table: 'none', source_id: 'none' }
  assert.equal(verifyClaimValue(unsourced, {}).value_check_status, 'not_applicable')
  const results = verifyReplyClaimValues([delivery], {})
  assert.equal(results[0].source_status, 'unsourced')
})

test('multilingual synthetic evaluation set matches expected claim-check outcomes', () => {
  const results = claimValueEvalCases.map((example) => ({
    ...example,
    actual: verifyClaimValue(example.claim, {
      products: example.products || [],
      offers: example.offers || [],
      reply: example.reply,
      language: example.language,
    }).value_check_status,
  }))

  assert.deepEqual(
    results.filter((item) => item.actual !== item.expected).map(({ id, expected, actual }) => ({ id, expected, actual })),
    [],
  )
  assert.equal(results.length, 26)
  assert.equal(results.filter((item) => item.actual === 'verified').length, 19)
  assert.equal(results.filter((item) => item.actual === 'mismatch').length, 5)
  assert.equal(results.filter((item) => item.actual === 'manual_review').length, 2)
})
