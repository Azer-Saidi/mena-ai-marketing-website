export type VisualRatio = 'square' | 'portrait' | 'story'
export type OfferExpiryStatus = 'none' | 'expired' | 'expiring' | 'active'
export type ExportSize = { width: number; height: number; platform: string }
export const VISUAL_RATIOS: Record<VisualRatio, ExportSize>
export function getExportSize(ratio: string): ExportSize
export function getOfferExpiryStatus(endDate: string | null | undefined, now?: number): OfferExpiryStatus
