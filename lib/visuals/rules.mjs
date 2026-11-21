export const VISUAL_RATIOS = {
  square: { width: 1080, height: 1080, platform: 'Instagram / Facebook feed' },
  portrait: { width: 1080, height: 1350, platform: 'Instagram / Facebook feed' },
  story: { width: 1080, height: 1920, platform: 'Stories / WhatsApp Status' },
}

export function getExportSize(ratio) {
  return VISUAL_RATIOS[ratio] ?? VISUAL_RATIOS.square
}

export function getOfferExpiryStatus(endDate, now = Date.now()) {
  if (!endDate) return 'none'
  const end = new Date(endDate).getTime()
  if (!Number.isFinite(end)) return 'none'
  if (end < now) return 'expired'
  if (end - now <= 48 * 60 * 60 * 1000) return 'expiring'
  return 'active'
}
