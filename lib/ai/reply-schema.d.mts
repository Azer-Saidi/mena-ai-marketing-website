export type ReplyClaim = {
  text: string
  type: 'price' | 'date' | 'stock' | 'delivery' | 'discount' | 'guarantee' | 'other'
  asserted_value: string | null
  source_table: 'products' | 'approved_offers' | 'business_profiles' | 'none'
  source_id: string
  status: 'sourced' | 'unsourced'
  value_check_status?: 'verified' | 'mismatch' | 'manual_review' | 'not_applicable'
  source_status?: 'sourced' | 'unsourced'
}

export type ReplyDraft = {
  text: string
  language: 'ar' | 'en' | 'fr'
  claims: ReplyClaim[]
}

export class ReplySchemaError extends Error {
  code: string
}

export const REPLY_SCHEMA_VERSION: 'reply-v2'
export const REPLY_SIMILARITY_THRESHOLD: number
export function calculateReplySimilarity(left: string, right: string): number

export function buildReplySetJsonSchema(count: number, language: string): Record<string, unknown>
export function parseReplySet(
  text: string,
  options: { expectedCount: number; language: string; allowedSourceRefs?: Set<string> },
): { replies: ReplyDraft[] }
export function parseReplySetWithRepair(
  text: string,
  options: { expectedCount: number; language: string; allowedSourceRefs?: Set<string> },
  repair: (validationCode: string) => Promise<{ text: string; model: string }>,
): { replies: ReplyDraft[]; repaired: boolean; repairResult: { text: string; model: string } | null }
