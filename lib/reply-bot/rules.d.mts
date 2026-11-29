export type DetectedReplyLanguage = 'ar' | 'darija-ar' | 'darija-latn' | 'fr' | 'en'
export type GroundingWarning = { uncitedPrice: boolean; uncitedStock: boolean; uncitedDelivery: boolean; uncitedOffer: boolean; uncitedStructuredClaim?: boolean; structuredClaimsInvalidated?: boolean }
export function detectCustomerLanguage(message?: string): DetectedReplyLanguage
export function formatWorkspaceCurrency(amount: number, currency?: string, locale?: string): string
export function findUncitedClaims(reply?: string, products?: Array<Record<string, unknown>>, offers?: Array<Record<string, unknown>>, businessContext?: string): GroundingWarning
export function hasUnresolvedClaims(warnings?: Record<string, boolean>, confirmed?: boolean): boolean
export function isReplyApprovedForCopy(status?: string): boolean
export function filterActiveOffers(offers?: Array<Record<string, unknown>>, now?: Date): Array<Record<string, unknown>>
export function findExpiredOfferMention(message?: string, offers?: Array<Record<string, unknown>>, now?: Date): Record<string, unknown> | null
export function isPersuasiveClaimAllowed(reply?: string, offers?: Array<Record<string, unknown>>): boolean
export function enforceReplySafety(reply?: string, options?: { tone?: string; language?: string; activeOffers?: Array<Record<string, unknown>>; allOffers?: Array<Record<string, unknown>>; now?: Date }): string
export function nextReplyStateAfterEdit(): 'generated'
