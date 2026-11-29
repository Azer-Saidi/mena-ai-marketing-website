import type { ReplyClaim, ReplyDraft } from './reply-schema.mjs'

export type ClaimValueCheckStatus = 'verified' | 'mismatch' | 'manual_review' | 'not_applicable'
export type CheckedReplyClaim = ReplyClaim & { value_check_status?: ClaimValueCheckStatus; source_status?: 'sourced' | 'unsourced' }
export type ClaimValueContext = {
  products?: Array<{ id: string; price?: number | string | null; currency?: string | null; stock_count?: number | null }>
  offers?: Array<{ id: string; discount?: string | null; start_date?: string; end_date?: string }>
  reply?: string | null
  language?: 'ar' | 'fr' | 'en'
}
export function verifyClaimValue(claim: ReplyClaim, context?: ClaimValueContext): { value_check_status: ClaimValueCheckStatus; source_status: 'sourced' | 'unsourced' }
export function verifyReplyClaimValues(claims?: ReplyClaim[], context?: ClaimValueContext): CheckedReplyClaim[]
export function completeOfferEndDateClaims(replyDraft: Pick<ReplyDraft, 'text' | 'claims'>, offers?: NonNullable<ClaimValueContext['offers']>, language?: 'ar' | 'fr' | 'en'): { claims: ReplyClaim[]; addedClaims: ReplyClaim[] }
