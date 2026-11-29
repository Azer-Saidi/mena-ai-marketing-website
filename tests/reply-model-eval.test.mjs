import assert from 'node:assert/strict'
import test from 'node:test'
import { scoreReplyModelCase, summarizeReplyModelEval } from '../lib/ai/reply-model-eval.mjs'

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
