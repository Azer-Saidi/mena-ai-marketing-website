export type DraftClaimStatus = 'sourced' | 'unsourced' | 'stale' | 'expired'
export type DraftClaimRecord = {
  claim_status: DraftClaimStatus
  value_check_status?: 'verified' | 'mismatch' | 'manual_review' | 'not_applicable' | 'pending'
  source_table: string
  source_id: string
  checked_at?: string
  [key: string]: unknown
}
export type ClaimSourceSnapshot = {
  source_table?: string | null
  source_id?: string | null
  freshness_status?: string
  end_date?: string
  [key: string]: unknown
}
export function reconcileDraftClaims(claims?: DraftClaimRecord[], sources?: ClaimSourceSnapshot[], now?: Date): DraftClaimRecord[]
export function hasBlockingDraftClaims(claims?: DraftClaimRecord[]): boolean
export function hasUnconfirmedUnsourcedClaims(claims?: DraftClaimRecord[], confirmed?: boolean): boolean
