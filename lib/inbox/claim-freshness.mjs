/** Reconcile persisted claim source refs against the latest owner-scoped source snapshot. */
export function reconcileDraftClaims(claims = [], sources = [], now = new Date()) {
  const sourceMap = new Map(sources.map((source) => [`${source.source_table}:${source.source_id}`, source]))
  return claims.map((claim) => {
    if (claim.claim_status === 'unsourced') return { ...claim, checked_at: now.toISOString() }

    const source = sourceMap.get(`${claim.source_table}:${claim.source_id}`)
    const staleStock = claim.claim_type === 'stock' && claim.source_table === 'products' &&
      source?.inventory_freshness_status === 'stale'
    if (!source || source.freshness_status === 'stale' || staleStock) {
      const expiredOffer = claim.source_table === 'approved_offers' && source &&
        typeof source.end_date === 'string' && new Date(source.end_date).getTime() < now.getTime()
      return {
        ...claim,
        claim_status: expiredOffer ? 'expired' : 'stale',
        checked_at: now.toISOString(),
      }
    }

    return { ...claim, claim_status: 'sourced', checked_at: now.toISOString() }
  })
}

export function hasBlockingDraftClaims(claims = []) {
  return claims.some((claim) => claim.claim_status === 'stale' || claim.claim_status === 'expired' || claim.value_check_status === 'mismatch')
}

export function hasUnconfirmedUnsourcedClaims(claims = [], confirmed = false) {
  return !confirmed && claims.some((claim) => claim.claim_status === 'unsourced' || ['manual_review', 'pending'].includes(claim.value_check_status))
}
