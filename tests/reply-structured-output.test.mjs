import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildReplySetJsonSchema,
  calculateReplySimilarity,
  parseReplySet,
  parseReplySetWithRepair,
  REPLY_SIMILARITY_THRESHOLD,
  ReplySchemaError,
} from '../lib/ai/reply-schema.mjs'
import { replySimilarityCases } from './fixtures/reply-similarity-cases.mjs'

const allowedSourceRefs = new Set(['products:product-1'])
const validReply = (text, claimList = []) => ({ text, language: 'en', claims: claimList })
const sourcedClaim = { text: 'Price is 20 TND', type: 'price', asserted_value: '20 TND', source_table: 'products', source_id: 'product-1', status: 'sourced' }
const unsourcedClaim = { text: 'Delivery is free', type: 'delivery', asserted_value: 'free delivery', source_table: 'none', source_id: 'none', status: 'unsourced' }

test('multilingual synthetic set calibrates duplicate threshold without accepting polarity reversals', () => {
  const outcomes = replySimilarityCases.map((example) => ({
    ...example,
    detectedDuplicate: calculateReplySimilarity(example.left, example.right) >= REPLY_SIMILARITY_THRESHOLD,
  }))
  const falsePositives = outcomes.filter((item) => !item.duplicate && item.detectedDuplicate)
  const falseNegatives = outcomes.filter((item) => item.duplicate && !item.detectedDuplicate)

  assert.deepEqual(falsePositives.map((item) => item.id), [])
  assert.deepEqual(falseNegatives.map((item) => item.id), [])
  assert.equal(outcomes.length, 15)
})

test('reply JSON schema requests all machine-checkable draft fields', () => {
  const schema = buildReplySetJsonSchema(3, 'en')
  assert.equal(schema.properties.replies.type, 'array')
  assert.deepEqual(schema.properties.replies.items.required, ['text', 'language', 'claims'])
  assert.match(schema.properties.replies.items.properties.claims.description, /every factual statement/i)
  assert.match(schema.properties.replies.items.properties.claims.description, /offer end date/i)
  assert.deepEqual(schema.properties.replies.items.properties.claims.items.required, ['text', 'type', 'asserted_value', 'source_table', 'source_id', 'status'])
})

test('strict parser accepts distinct replies with sourced and unsourced claims', () => {
  const result = parseReplySet(JSON.stringify({ replies: [
    validReply('Thanks for asking about our product.', [sourcedClaim]),
    validReply('I can help you choose the right option.', [unsourcedClaim]),
    validReply('Tell me what details you would like to know.'),
  ] }), { expectedCount: 3, language: 'en', allowedSourceRefs })

  assert.equal(result.replies.length, 3)
  assert.equal(result.replies[0].claims[0].source_id, 'product-1')
  assert.equal(result.replies[1].claims[0].status, 'unsourced')
})

test('strict parser rejects malformed JSON and missing or extra fields', () => {
  assert.throws(() => parseReplySet('not json', { expectedCount: 1, language: 'en' }), ReplySchemaError)
  assert.throws(() => parseReplySet(JSON.stringify({ replies: [validReply('Hello')] }), { expectedCount: 2, language: 'en' }), ReplySchemaError)
  assert.throws(() => parseReplySet(JSON.stringify({ replies: [{ ...validReply('Hello'), extra: true }] }), { expectedCount: 1, language: 'en' }), ReplySchemaError)
})

test('strict parser rejects wrong language and unsupported source references', () => {
  assert.throws(() => parseReplySet(JSON.stringify({ replies: [{ ...validReply('Bonjour'), language: 'fr' }] }), { expectedCount: 1, language: 'en' }), ReplySchemaError)
  const badClaim = { ...sourcedClaim, source_id: 'another-owner-id' }
  assert.throws(() => parseReplySet(JSON.stringify({ replies: [validReply('The item costs 20 TND.', [badClaim])] }), { expectedCount: 1, language: 'en', allowedSourceRefs }), (error) => error.code === 'reply_claim_source_invalid')
})

test('strict parser requires uncheckable other claims to be unsourced and valueless', () => {
  const invalidOther = { ...sourcedClaim, type: 'other', asserted_value: 'some unsupported fact' }
  assert.throws(
    () => parseReplySet(JSON.stringify({ replies: [validReply('I can confirm that detail.', [invalidOther])] }), { expectedCount: 1, language: 'en', allowedSourceRefs }),
    (error) => error.code === 'reply_other_claim_must_be_unsourced',
  )

  const safeOther = { ...invalidOther, asserted_value: null, source_table: 'none', source_id: 'none', status: 'unsourced' }
  assert.doesNotThrow(() => parseReplySet(
    JSON.stringify({ replies: [validReply('I can confirm that detail.', [safeOther])] }),
    { expectedCount: 1, language: 'en', allowedSourceRefs },
  ))
})

test('strict parser rejects duplicate and near-duplicate suggestions', () => {
  const first = 'Thank you for contacting our friendly team about your selected product. We can help answer questions and guide your purchase with clear information.'
  const nearDuplicate = first.replace('friendly', 'helpful')
  assert.throws(() => parseReplySet(JSON.stringify({ replies: [
    validReply(first),
    validReply(nearDuplicate),
  ] }), { expectedCount: 2, language: 'en' }), (error) => error.code === 'reply_options_not_distinct')
})

test('structured reply parser makes one repair attempt and accepts the corrected output', async () => {
  let repairCalls = 0
  const valid = JSON.stringify({ replies: [validReply('Thanks for reaching out about this item.')] })
  const result = await parseReplySetWithRepair('{bad json', { expectedCount: 1, language: 'en' }, async (code) => {
    repairCalls += 1
    assert.equal(code, 'reply_json_invalid')
    return { text: valid, model: 'groq:test-model' }
  })

  assert.equal(repairCalls, 1)
  assert.equal(result.repaired, true)
  assert.equal(result.repairResult.model, 'groq:test-model')
  assert.equal(result.replies[0].text, 'Thanks for reaching out about this item.')
})

test('structured reply parser does not enter a second repair loop', async () => {
  let repairCalls = 0
  await assert.rejects(
    parseReplySetWithRepair('{bad json', { expectedCount: 1, language: 'en' }, async () => {
      repairCalls += 1
      return { text: '{still bad', model: 'groq:test-model' }
    }),
    (error) => error.code === 'reply_schema_repair_failed',
  )
  assert.equal(repairCalls, 1)
})
