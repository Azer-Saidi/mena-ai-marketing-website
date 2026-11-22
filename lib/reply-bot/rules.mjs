const TUNISIAN_LATIN = /\b(?:chneya|chnowa|chnou|barcha|brcha|win|wa9tech|we9tech|nheb|n7eb|3andkom|3andek|b9adech|b9addech|9adech|tawa|taw|behi|behy|mta3|ena|chnowa|kifech)\b/i
const TUNISIAN_ARABIC = /(?:برشا|بزاف|شنوة|شنو|وين|عسلامة|نحب|قداش|توة|باهي|متاع|كيفاش|فاش)/u
const FRENCH = /\b(?:bonjour|bonsoir|merci|combien|prix|livraison|disponible|vous|votre|est-ce|commande|produit)\b/i
const PRICE_CURRENCY = /(?:\b\d+(?:[.,]\d{1,3})?\s?(?:TND|SAR|BHD|QAR|USD|EUR)\b|(?:TND|SAR|BHD|QAR|USD|EUR)\s?\d+(?:[.,]\d{1,3})?)/i
const PRICE_UNCERTAINTY = /\b(?:price|cost|costs|priced|tarif|prix|السعر|ثمن|سوم)\b[^.!?]{0,45}\b(?:not confirmed|not listed|not available|confirm|vérifier|غير متوفر|غير مؤكد|نتأكد|نأكد)\b/i

export function detectCustomerLanguage(message = '') {
  if (/[\u0600-\u06ff]/u.test(message)) {
    return TUNISIAN_ARABIC.test(message) ? 'darija-ar' : 'ar'
  }
  if (TUNISIAN_LATIN.test(message)) return 'darija-latn'
  if (FRENCH.test(message)) return 'fr'
  return 'en'
}

export function formatWorkspaceCurrency(amount, currency = 'TND', locale = 'en-TN') {
  const supported = ['TND', 'SAR', 'BHD', 'QAR', 'USD', 'EUR']
  const safeCurrency = String(currency || '').toUpperCase()
  if (!safeCurrency) return new Intl.NumberFormat(locale || 'en-TN').format(amount)
  if (!supported.includes(safeCurrency)) return `${new Intl.NumberFormat(locale || 'en-TN').format(amount)} ${safeCurrency}`
  return new Intl.NumberFormat(locale || 'en-TN', { style: 'currency', currency: safeCurrency, maximumFractionDigits: 3 }).format(amount)
}

export function findUncitedClaims(reply = '', products = [], offers = [], businessContext = '') {
  const currencyAmounts = [...reply.matchAll(/(\d+(?:[.,]\d{1,3})?)\s?(?:TND|SAR|BHD|QAR|USD|EUR)|(?:TND|SAR|BHD|QAR|USD|EUR)\s?(\d+(?:[.,]\d{1,3})?)/gi)]
  const citedPrice = currencyAmounts.length > 0 && currencyAmounts.every((match) => {
    const amount = Number((match[1] || match[2]).replace(',', '.'))
    const currency = (match[0].match(/TND|SAR|BHD|QAR|USD|EUR/i) || [''])[0].toUpperCase()
    return products.some((item) => Number(item.price) === amount && String(item.currency || '').toUpperCase() === currency)
  })
  const asksAboutPriceWithoutAnswer = PRICE_UNCERTAINTY.test(reply)
  const positiveStockClaim = /\b(?:in stock|available now|we have \d+)\b|(?:متوفر|متوفرة|متاح|متاحة)/iu.test(reply)
  const negativeStockClaim = /\b(?:out of stock|not available|stock is empty)\b|(?:غير متوفر|غير متوفرة|نفد المخزون)/iu.test(reply)
  const positiveStockKnown = products.some((item) => item.stock_count != null ? item.stock_count > 0 : item.inStock === true)
  const negativeStockKnown = products.some((item) => item.stock_count != null ? item.stock_count <= 0 : item.inStock === false)
  const deliveryDetails = /\b(?:free delivery|delivery is free|delivery in \d+\s?(?:hours?|days?)|shipping in \d+\s?(?:hours?|days?)|deliver(?:y|s)? within \d+\s?(?:hours?|days?))\b|(?:توصيل مجاني|التوصيل خلال \d+)/iu
  const deliveryClaim = deliveryDetails.test(reply)
  const deliveryKnown = deliveryDetails.test(businessContext)
  const discountClaim = /\b(?:\d+\s?%\s?(?:off|discount)|discount|special offer|promotion|promo code)\b|(?:خصم|تخفيض|عرض خاص)/iu.test(reply)
  const guaranteeClaim = /\b(?:guarantee|guaranteed|promise(?:d)? results?|results guaranteed)\b|(?:مضمون|نتائج مضمونة)/iu.test(reply)
  const hasKnownDiscount = offers.some((offer) => offer.is_approved && new Date(offer.end_date).getTime() >= Date.now() && [offer.name, offer.discount].some((value) => value && reply.toLocaleLowerCase().includes(String(value).toLocaleLowerCase())))
  const hasKnownGuarantee = offers.some((offer) => offer.is_approved && new Date(offer.end_date).getTime() >= Date.now() && /guarantee|guaranteed|promise|مضمون|نتائج مضمونة/iu.test(`${offer.name} ${offer.discount || ''}`))
  return {
    uncitedPrice: PRICE_CURRENCY.test(reply) && !citedPrice && !asksAboutPriceWithoutAnswer,
    uncitedStock: (positiveStockClaim && !positiveStockKnown) || (negativeStockClaim && !negativeStockKnown),
    uncitedDelivery: deliveryClaim && !deliveryKnown,
    uncitedOffer: (discountClaim && !hasKnownDiscount) || (guaranteeClaim && !hasKnownGuarantee),
  }
}

export function hasUnresolvedClaims(warnings = {}, confirmed = false) {
  return Object.values(warnings).some(Boolean) && !confirmed
}

export function isReplyApprovedForCopy(status) {
  return status === 'approved' || status === 'sent'
}

export function filterActiveOffers(offers = [], now = new Date()) {
  return offers.filter((offer) => offer.is_approved === true && new Date(offer.start_date).getTime() <= now.getTime() && new Date(offer.end_date).getTime() >= now.getTime())
}

export function findExpiredOfferMention(message = '', offers = [], now = new Date()) {
  const lowerMessage = message.toLocaleLowerCase()
  return offers.find((offer) => offer.is_approved && new Date(offer.end_date).getTime() < now.getTime() && [offer.name, offer.discount].some((value) => value && lowerMessage.includes(String(value).toLocaleLowerCase()))) ?? null
}

export function isPersuasiveClaimAllowed(reply = '', offers = []) {
  const discountClaim = /\b(?:\d+\s?%\s?(?:off|discount)|discount|special offer|promotion)\b|(?:خصم|تخفيض|عرض خاص)/iu.test(reply)
  const guaranteeClaim = /\b(?:guarantee|guaranteed|promise(?:d)? results?|results guaranteed)\b|(?:مضمون|نتائج مضمونة)/iu.test(reply)
  const activeApprovedOffers = offers.filter((offer) => offer.is_approved && new Date(offer.end_date).getTime() >= Date.now())
  const discountAllowed = !discountClaim || activeApprovedOffers.some((offer) => [offer.name, offer.discount].some((value) => value && reply.toLocaleLowerCase().includes(String(value).toLocaleLowerCase())))
  const guaranteeAllowed = !guaranteeClaim || activeApprovedOffers.some((offer) => /guarantee|guaranteed|promise|مضمون|نتائج مضمونة/iu.test(`${offer.name} ${offer.discount || ''}`))
  return discountAllowed && guaranteeAllowed
}

export function enforceReplySafety(reply = '', { tone = '', language = 'en', activeOffers = [], allOffers = [], now = new Date() } = {}) {
  const expired = findExpiredOfferMention(reply, allOffers, now)
  if (expired) return safeUnverifiedReply(language)
  const hasUnsupportedPersuasiveClaim = String(tone).toLowerCase() === 'persuasive' && !isPersuasiveClaimAllowed(reply, activeOffers)
  if (hasUnsupportedPersuasiveClaim) return safeUnverifiedReply(language)
  return reply
}

function safeUnverifiedReply(language) {
  if (language === 'ar') return 'شكرًا لرسالتك. نحتاج إلى تأكيد التفاصيل الحالية قبل أن نعدك بأي سعر أو عرض أو موعد.'
  if (language === 'fr') return 'Merci pour votre message. Nous devons confirmer les informations actuelles avant de vous annoncer un prix, une offre ou un délai.'
  return 'Thanks for your message. We need to confirm the current details before quoting a price, offer, or delivery time.'
}

export function nextReplyStateAfterEdit() {
  return 'generated'
}
