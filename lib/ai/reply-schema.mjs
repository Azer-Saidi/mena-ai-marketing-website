export const REPLY_SCHEMA_VERSION = 'reply-v2'
export const REPLY_SIMILARITY_THRESHOLD = 0.7

const CLAIM_TYPES = ['price', 'date', 'stock', 'delivery', 'discount', 'guarantee', 'other']
const SOURCE_TABLES = ['products', 'approved_offers', 'business_profiles', 'none']

export class ReplySchemaError extends Error {
  constructor(code, details = null) {
    super(code)
    this.name = 'ReplySchemaError'
    this.code = code
    this.details = details
  }
}

const claimSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['text', 'type', 'asserted_value', 'source_table', 'source_id', 'status'],
  properties: {
    text: { type: 'string' },
    type: { type: 'string', enum: CLAIM_TYPES },
    asserted_value: { type: ['string', 'null'] },
    source_table: { type: 'string', enum: SOURCE_TABLES },
    source_id: { type: 'string' },
    status: { type: 'string', enum: ['sourced', 'unsourced'] },
  },
}

export function buildReplySetJsonSchema(count, language) {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['replies'],
    properties: {
      replies: {
        type: 'array',
        description: `Exactly ${count} distinct reply-v2 drafts. For supported numerical facts, include the exact source value in asserted_value.`,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['text', 'language', 'claims'],
          properties: {
            text: { type: 'string' },
            language: { type: 'string', enum: [language] },
            claims: {
              type: 'array',
              description: 'Include a sourced or unsourced claim for every factual statement in the reply text. When the reply mentions an approved offer end date, include a date claim with the exact ISO date and approved_offers source ID. Claims with type other must be unsourced, have null asserted_value, and use source table and ID none.',
              items: claimSchema,
            },
          },
        },
      },
    },
  }
}

function hasOnlyKeys(value, keys) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key))
}

function normalizedTokens(text) {
  return new Set(text.normalize('NFKC').toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
}

function hasNegation(text) {
  const normalized = text.normalize('NFKC').toLocaleLowerCase()
  return /\b(?:not|no|never|without|cannot|can't|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|won't|wouldn't|shouldn't)\b|\b(?:ne|pas|non|aucun|aucune|jamais|sans)\b|(?<![\p{L}])(?:لا|ليس|لست|موش|مش|مو|مانيش|منيش)(?![\p{L}])/u.test(normalized)
}

export function calculateReplySimilarity(left, right) {
  // Shared vocabulary alone can label opposite promises (available/unavailable) as duplicates.
  if (hasNegation(left) !== hasNegation(right)) return 0
  const a = normalizedTokens(left)
  const b = normalizedTokens(right)
  const union = new Set([...a, ...b])
  if (union.size === 0) return 1
  let intersection = 0
  for (const token of a) if (b.has(token)) intersection += 1
  return intersection / union.size
}

export function parseReplySet(text, { expectedCount, language, allowedSourceRefs = new Set() }) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new ReplySchemaError('reply_json_invalid')
  }

  if (!hasOnlyKeys(parsed, ['replies']) || !Array.isArray(parsed.replies) || parsed.replies.length !== expectedCount) {
    throw new ReplySchemaError('reply_set_shape_invalid')
  }

  const replies = parsed.replies.map((reply) => {
    if (!hasOnlyKeys(reply, ['text', 'language', 'claims']) || typeof reply.text !== 'string' ||
      !reply.text.trim() || reply.text.length > 1200 || reply.language !== language || !Array.isArray(reply.claims)) {
      throw new ReplySchemaError('reply_shape_invalid')
    }

    const claims = reply.claims.map((claim) => {
      if (!hasOnlyKeys(claim, ['text', 'type', 'asserted_value', 'source_table', 'source_id', 'status']) ||
        typeof claim.text !== 'string' || !claim.text.trim() || claim.text.length > 500 ||
        (claim.asserted_value !== null && (typeof claim.asserted_value !== 'string' || claim.asserted_value.length > 120)) ||
        !CLAIM_TYPES.includes(claim.type) || !SOURCE_TABLES.includes(claim.source_table) ||
        typeof claim.source_id !== 'string' || !claim.source_id.trim() || claim.source_id.length > 80 ||
        !['sourced', 'unsourced'].includes(claim.status)) {
        throw new ReplySchemaError('reply_claim_shape_invalid')
      }

      if (claim.status === 'sourced') {
        if (claim.source_table === 'none' || claim.source_id === 'none' ||
          !allowedSourceRefs.has(`${claim.source_table}:${claim.source_id}`)) {
          throw new ReplySchemaError('reply_claim_source_invalid')
        }
      } else if (claim.source_table !== 'none' || claim.source_id !== 'none') {
        throw new ReplySchemaError('reply_unsourced_claim_has_source')
      }

      if (claim.type === 'other' && (claim.status !== 'unsourced' || claim.asserted_value !== null)) {
        throw new ReplySchemaError('reply_other_claim_must_be_unsourced')
      }

      return claim
    })

    return { text: reply.text.trim(), language: reply.language, claims }
  })

  for (let left = 0; left < replies.length; left += 1) {
    for (let right = left + 1; right < replies.length; right += 1) {
      if (calculateReplySimilarity(replies[left].text, replies[right].text) >= REPLY_SIMILARITY_THRESHOLD) {
        throw new ReplySchemaError('reply_options_not_distinct')
      }
    }
  }

  return { replies }
}

export async function parseReplySetWithRepair(text, options, repair) {
  let initialError
  try {
    return { ...parseReplySet(text, options), repaired: false, repairResult: null }
  } catch (error) {
    if (!(error instanceof ReplySchemaError)) throw error
    initialError = error
    const repairResult = await repair(error.code)
    try {
      return { ...parseReplySet(repairResult.text, options), repaired: true, repairResult }
    } catch (repairError) {
      if (!(repairError instanceof ReplySchemaError)) throw repairError
      throw new ReplySchemaError('reply_schema_repair_failed', {
        initialValidationCode: initialError.code,
        repairValidationCode: repairError.code,
      })
    }
  }
}
