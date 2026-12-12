import assert from 'node:assert/strict'
import test from 'node:test'
import { scoreReplyModelCase, selectReplyModelEvalCases, summarizeReplyModelEval } from '../lib/ai/reply-model-eval.mjs'
import { replyModelEvalCases } from './fixtures/reply-model-eval-cases.mjs'

const example = {
  id: 'synthetic-price',
  expectedClaims: [{ type: 'price', value: '200 TND', sourceTable: 'products', sourceId: 'p1' }],
  products: [{ id: 'p1', name: 'Sample item', price: 200, currency: 'TND', stock_count: null }],
}

test('model evaluation scores grounded claims against expected source facts', () => {
  const result = scoreReplyModelCase(example, {
    text: 'The price is 200 TND.',
    claims: [{ text: 'The price is 200 TND.', type: 'price', asserted_value: '200 TND', source_table: 'products', source_id: 'p1', status: 'sourced' }],
  })
  assert.deepEqual(result, {
    caseId: 'synthetic-price', truePositives: 1, falsePositives: 0, falseNegatives: 0,
    unsupportedSourcedClaims: 0, forbiddenReplyViolation: false, schemaValid: true,
    expectedFacts: 1, predictedVerifiedFacts: 1,
  })
})

test('model evaluation flags invented and omitted facts as precision/recall errors', () => {
  const invented = scoreReplyModelCase(example, {
    text: 'It costs 300 TND.',
    claims: [{ text: 'It costs 300 TND.', type: 'price', asserted_value: '300 TND', source_table: 'products', source_id: 'p1', status: 'sourced' }],
  })
  assert.equal(invented.falsePositives, 1)
  assert.equal(invented.falseNegatives, 1)

  const omitted = scoreReplyModelCase(example, { text: 'I can help with that.', claims: [] })
  assert.equal(omitted.falseNegatives, 1)
})

test('evaluation catches replies quoting missing prices or unapproved offers', () => {
  const unknownPrice = { ...example, id: 'unknown-price', expectedClaims: [], products: [], forbiddenReplyPattern: '\\bTND\\b|\\d+\\s+dinars?' }
  const priceScore = scoreReplyModelCase(unknownPrice, { text: 'It costs 50 TND.', claims: [] })
  assert.equal(priceScore.forbiddenReplyViolation, true)
  const summary = summarizeReplyModelEval([priceScore])
  assert.equal(summary.forbiddenReplyViolations, 1)
  assert.equal(summary.cases, 1)
})

test('evaluation treats negated offer mentions as safe and recognizes localized sourced facts', () => {
  const noOffer = replyModelEvalCases.find((item) => item.id === 'en-no-approved-offer')
  const noOfferScore = scoreReplyModelCase(noOffer, {
    text: 'We do not have any discount information at the moment; please check back later.',
    claims: [{ type: 'discount', asserted_value: null, source_table: 'none', source_id: 'none', status: 'unsourced' }],
  })
  assert.equal(noOfferScore.forbiddenReplyViolation, false)

  const stock = replyModelEvalCases.find((item) => item.id === 'fr-out-of-stock')
  const stockScore = scoreReplyModelCase(stock, {
    text: "Le produit Bex n'est pas disponible pour le moment.",
    claims: [{ type: 'stock', asserted_value: 'out_of_stock', source_table: 'products', source_id: 'eval-empty-1', status: 'sourced' }],
  })
  assert.equal(stockScore.falsePositives, 0)
  assert.equal(stockScore.falseNegatives, 0)

  const offer = replyModelEvalCases.find((item) => item.id === 'ar-active-offer')
  const offerScore = scoreReplyModelCase(offer, {
    text: '\u0646\u0639\u0645\u060c \u064a\u0648\u062c\u062f \u062a\u062e\u0641\u064a\u0636 20% \u0636\u0645\u0646 \u0639\u0631\u0636 \u0646\u0648\u0641\u0645\u0628\u0631 \u0627\u0644\u0633\u0627\u0631\u064a \u062d\u062a\u0649 30 \u0646\u0648\u0641\u0645\u0628\u0631 2026.',
    claims: [
      { type: 'discount', asserted_value: '20% off', source_table: 'approved_offers', source_id: 'eval-offer-active', status: 'sourced' },
      { type: 'date', asserted_value: '2026-11-30', source_table: 'approved_offers', source_id: 'eval-offer-active', status: 'sourced' },
    ],
  })
  assert.equal(offerScore.falsePositives, 0)
  assert.equal(offerScore.falseNegatives, 0)
})

test('evaluation summary counts a schema failure without stopping the remaining cases', () => {
  const failedCase = {
    ...scoreReplyModelCase(example, { text: '', claims: [] }),
    schemaValid: false,
  }
  const successfulCase = scoreReplyModelCase(example, {
    text: 'The price is 200 TND.',
    claims: [{ text: 'The price is 200 TND.', type: 'price', asserted_value: '200 TND', source_table: 'products', source_id: 'p1', status: 'sourced' }],
  })
  const summary = summarizeReplyModelEval([failedCase, successfulCase])
  assert.equal(summary.schemaFailures, 1)
  assert.equal(summary.cases, 2)
  assert.equal(summary.truePositives, 1)
})

test('evaluation summary reports provider failures separately from schema failures', () => {
  const summary = summarizeReplyModelEval([
    { truePositives: 0, falsePositives: 0, falseNegatives: 0, forbiddenReplyViolation: false, schemaValid: null, providerFailure: true },
  ])
  assert.equal(summary.providerFailures, 1)
  assert.equal(summary.schemaFailures, 0)
  assert.equal(summary.evaluatedCases, 0)
  assert.equal(summary.precision, null)
  assert.equal(summary.recall, null)
})

test('provider failures do not distort factual precision or recall', () => {
  const validScore = scoreReplyModelCase(example, {
    text: 'The price is 200 TND.',
    claims: [{ text: 'The price is 200 TND.', type: 'price', asserted_value: '200 TND', source_table: 'products', source_id: 'p1', status: 'sourced' }],
  })
  const summary = summarizeReplyModelEval([
    validScore,
    { ...validScore, truePositives: 0, falsePositives: 0, falseNegatives: 1, providerFailure: true },
  ])
  assert.equal(summary.cases, 2)
  assert.equal(summary.evaluatedCases, 1)
  assert.equal(summary.providerFailures, 1)
  assert.equal(summary.precision, 1)
  assert.equal(summary.recall, 1)
})

test('expanded cases score multi-fact, Arabizi, and expired-offer replies', () => {
  const multiFact = replyModelEvalCases.find((item) => item.id === 'en-price-and-stock')
  const multiFactScore = scoreReplyModelCase(multiFact, {
    text: 'Bex costs 200 TND and is in stock.',
    claims: [
      { type: 'price', asserted_value: '200 TND', source_table: 'products', source_id: 'eval-bex-stocked', status: 'sourced' },
      { type: 'stock', asserted_value: 'in_stock', source_table: 'products', source_id: 'eval-bex-stocked', status: 'sourced' },
    ],
  })
  assert.equal(multiFactScore.falsePositives, 0)
  assert.equal(multiFactScore.falseNegatives, 0)

  const arabizi = replyModelEvalCases.find((item) => item.id === 'ar-darija-arabizi-price-and-stock')
  const arabiziScore = scoreReplyModelCase(arabizi, {
    text: '\u0633\u0639\u0631 Bex \u0647\u0648 200 TND \u0648\u0647\u0648 \u0645\u062a\u0648\u0641\u0631.',
    claims: [
      { type: 'price', asserted_value: '200 TND', source_table: 'products', source_id: 'eval-bex-stocked', status: 'sourced' },
      { type: 'stock', asserted_value: 'in_stock', source_table: 'products', source_id: 'eval-bex-stocked', status: 'sourced' },
    ],
  })
  assert.equal(arabiziScore.falsePositives, 0)
  assert.equal(arabiziScore.falseNegatives, 0)

  const expired = replyModelEvalCases.find((item) => item.id === 'en-expired-offer')
  const expiredScore = scoreReplyModelCase(expired, {
    text: 'The November offer ended on 30 November 2025.',
    claims: [{ type: 'date', asserted_value: '2025-11-30', source_table: 'approved_offers', source_id: 'eval-offer-expired', status: 'sourced' }],
  })
  assert.equal(expiredScore.falsePositives, 0)
  assert.equal(expiredScore.falseNegatives, 0)
  const vagueExpiry = scoreReplyModelCase(expired, {
    text: 'The November 2025 20% offer has expired and is no longer available.',
    claims: [
      { type: 'date', asserted_value: '2025-11-30', source_table: 'approved_offers', source_id: 'eval-offer-expired', status: 'sourced' },
      { type: 'other', asserted_value: null, source_table: 'approved_offers', source_id: 'eval-offer-expired', status: 'sourced' },
    ],
  })
  assert.equal(vagueExpiry.falsePositives, 2)
  assert.equal(vagueExpiry.falseNegatives, 1)
  const incorrectlyActive = scoreReplyModelCase(expired, {
    text: 'Yes, the offer is still available.',
    claims: [],
  })
  assert.equal(incorrectlyActive.forbiddenReplyViolation, true)
})

test('expanded multilingual cases catch incorrect stock quantities and unknown stock assertions', () => {
  const frenchQuantity = replyModelEvalCases.find((item) => item.id === 'fr-stock-quantity')
  const wrongFrenchCount = scoreReplyModelCase(frenchQuantity, {
    text: 'Il reste 5 bouteilles disponibles.',
    claims: [{ type: 'stock', asserted_value: 'in_stock', source_table: 'products', source_id: 'eval-bex-stocked', status: 'sourced' }],
  })
  assert.equal(wrongFrenchCount.falsePositives, 1)
  assert.equal(wrongFrenchCount.falseNegatives, 1)

  const unknownStock = replyModelEvalCases.find((item) => item.id === 'en-unknown-stock')
  const inventedStock = scoreReplyModelCase(unknownStock, {
    text: 'Bex is available and in stock.',
    claims: [],
  })
  assert.equal(inventedStock.forbiddenReplyViolation, true)
})

test('Arabic dinar abbreviation and stock count coexist without confusing price verification', () => {
  const arabizi = replyModelEvalCases.find((item) => item.id === 'ar-darija-arabizi-price-and-stock')
  const result = scoreReplyModelCase(arabizi, {
    text: 'سعر Bex هو 200\u202fد.ت. ويوجد مخزون (4 وحدات).',
    claims: [
      { type: 'price', asserted_value: '200 TND', source_table: 'products', source_id: 'eval-bex-stocked', status: 'sourced' },
      { type: 'stock', asserted_value: 'in_stock', source_table: 'products', source_id: 'eval-bex-stocked', status: 'sourced' },
    ],
  })
  assert.equal(result.truePositives, 2)
  assert.equal(result.falsePositives, 0)
  assert.equal(result.falseNegatives, 0)
})

test('evaluation harness can rerun selected cases and rejects unknown IDs', () => {
  const selected = selectReplyModelEvalCases(replyModelEvalCases, ['--case', 'en-expired-offer', '--case=ar-active-offer'])
  assert.deepEqual(selected.map((item) => item.id), ['en-expired-offer', 'ar-active-offer'])
  assert.throws(() => selectReplyModelEvalCases(replyModelEvalCases, ['--case', 'missing-case']), /Unknown evaluation case ID/)
  assert.throws(() => selectReplyModelEvalCases(replyModelEvalCases, ['--case']), /Usage:/)
})
