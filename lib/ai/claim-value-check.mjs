function normalizeText(value) {
  return String(value ?? '').normalize('NFKC').trim().toLocaleLowerCase().replace(/\s+/g, ' ')
}

function normalizeDigits(value) {
  return String(value ?? '').normalize('NFKC').replace(/\u066a/g, '%').replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => {
    const code = digit.charCodeAt(0)
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660)
  })
}

function parseMoney(value) {
  const match = String(value ?? '').normalize('NFKC').trim().match(/^(?:([A-Z]{3})\s*)?(\d+(?:[.,]\d{1,3})?)(?:\s*([A-Z]{3}))?$/i)
  if (!match) return null
  if (match[1] && match[3] && match[1].toUpperCase() !== match[3].toUpperCase()) return null
  return { amount: Number(match[2].replace(',', '.')), currency: (match[1] || match[3])?.toUpperCase() ?? null }
}

function dateMatches(value, sourceDate) {
  if (!value || !sourceDate) return false
  const expected = new Date(sourceDate)
  if (!Number.isFinite(expected.getTime())) return false
  const normalized = String(value).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return normalized === expected.toISOString().slice(0, 10)
  const actual = new Date(normalized)
  return Number.isFinite(actual.getTime()) && actual.getTime() === expected.getTime()
}

function replyContainsDate(reply, sourceDate, language) {
  if (!reply || !sourceDate) return false
  const date = new Date(sourceDate)
  if (!Number.isFinite(date.getTime())) return false
  const normalize = (value) => normalizeDigits(value).normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const replyText = normalize(reply)
  if (replyText.includes(normalize(date.toISOString().slice(0, 10)))) return true
  const locales = language === 'ar' ? ['ar-TN', 'ar'] : language === 'fr' ? ['fr-FR'] : ['en-GB', 'en-US']
  return locales.some((locale) => {
    const formatted = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
    return replyText.includes(normalize(formatted))
  })
}

function extractMoneyMentions(text, expectedCurrency) {
  const digits = normalizeDigits(text)
  const aliases = {
    TND: /dinars?|\u062f\.\u062a|\u062f\u0646\u0627\u0646\u064a\u0631|\u062f\u064a\u0646\u0627\u0631/giu,
    SAR: /riyals?|\u0631\u064a\u0627\u0644\u0627\u062a|\u0631\u064a\u0627\u0644/giu,
    BHD: /dinars?|bahreinis?|\u062f\u0646\u0627\u0646\u064a\u0631|\u062f\u064a\u0646\u0627\u0631/giu,
    QAR: /riyals?|\u0631\u064a\u0627\u0644\u0627\u062a|\u0631\u064a\u0627\u0644/giu,
    USD: /us dollars?|dollars?|[$]/giu,
    EUR: /euros?|\u20ac/giu,
  }
  const normalizedCurrency = String(expectedCurrency || '').toUpperCase()
  const withAliases = digits.replace(aliases[normalizedCurrency] || /$^/gu, ` ${normalizedCurrency} `)
  const normalized = withAliases.replace(/\b(TND|SAR|BHD|QAR|USD|EUR)\s*(\d+(?:[.,]\d{1,3})?)/gi, '$2 $1')
  const explicitCurrencyMentions = /\b(?:(TND|SAR|BHD|QAR|USD|EUR)\s*(\d+(?:[.,]\d{1,3})?)|(\d+(?:[.,]\d{1,3})?)\s*(TND|SAR|BHD|QAR|USD|EUR))\b/gi
  return [...normalized.matchAll(explicitCurrencyMentions)]
    .map((match) => parseMoney(`${match[2] || match[3]} ${match[1] || match[4]}`))
    .filter(Boolean)
}
function stockPolarity(text) {
  const normalized = normalizeText(text)
  const positive = /\b(?:in stock|available|we have|en stock|disponibles?|fama|famma|mawjoud(?:a|in)?|3andna|3anna)\b|(?:\u0645\u062a\u0648\u0641\u0631|\u0645\u062a\u0648\u0641\u0631\u0629|\u0645\u0648\u062c\u0648\u062f|\u0645\u0648\u062c\u0648\u062f\u0629|\u064a\u062a\u0648\u0641\u0631|\u062a\u062a\u0648\u0641\u0631|\u0645\u062a\u0627\u062d|\u0645\u062a\u0627\u062d\u0629|\u0641\u0645\u0627|\u0639\u0646\u062f\u0646\u0627|\u0639\u0646\u0627|\u064a\u0648\u062c\u062f)/u.test(normalized)
  const negative = /\b(?:out of stock|not available|unavailable|no stock|indisponible|non disponible|pas disponible|n['\u2019]est pas disponible|ne\s+\S+(?:\s+\S+){0,2}\s+pas disponible|pas en stock|n['\u2019]est pas en stock|ne\s+\S+(?:\s+\S+){0,2}\s+pas en stock|aucun stock|pas de stock|rupture de stock|en rupture(?: de stock)?|ma\s+famm?e?ch|ma\s+famm?a\s+ch|ma\s+3and(?:na|nech)|mouch\s+(?:mawjoud(?:a)?|available|en stock)|mawjoudech)\b|(?:\u0645\u0648\u0634 \u0645\u062a\u0648\u0641\u0631|\u0645\u0648\u0634 \u0645\u062a\u0648\u0641\u0631\u0629|\u0645\u0634 \u0645\u062a\u0648\u0641\u0631|\u0645\u0634 \u0645\u062a\u0648\u0641\u0631\u0629|\u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631|\u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631\u0629|\u0646\u0641\u062f \u0627\u0644\u0645\u062e\u0632\u0648\u0646|\u0645\u0627 \u0641\u0645\u0627\u0634|\u0645\u0627\u0641\u0645\u0627\u0634|\u0645\u0627 \u062b\u0645\u0627\u0634|\u0645\u0627 \u0639\u0646\u062f\u0646\u0627\u0634|\u0645\u0648\u0634 \u0645\u0648\u062c\u0648\u062f(?:\u0629)?|\u0645\u0634 \u0645\u0648\u062c\u0648\u062f(?:\u0629)?)/u.test(normalized)
  if (negative) return 'out_of_stock'
  if (positive) return 'in_stock'
  return null
}

function extractStockCount(text) {
  const normalized = normalizeDigits(text).normalize('NFKC')
  const patterns = [
    /\b(?:we have|have|stock of|stock is)\s+(\d+)\b/i,
    /\b(\d+)\s+(?:items?|units?)\s+(?:available|in stock)\b/i,
    /\b(?:nous avons|il nous reste|il reste|stock de)\s+(\d+)\b/i,
    /\b(\d+)\s+(?:articles?|unit[eé]s?|produits?|pi[eè]ces?|bouteilles?)\s+(?:disponibles?|en stock)\b/i,
    /(?:\u0644\u062f\u064a\u0646\u0627|\u0639\u0646\u062f\u0646\u0627|\u0639\u0646\u0627|\u0628\u0627\u0642\u064a|\u0628\u0642\u064a|\u064a\u0648\u062c\u062f(?: \u0644\u062f\u064a\u0646\u0627)?)\s*(\d+)/u,
    /(\d+)\s*(?:\u0642\u0637\u0639\u0629|\u0642\u0637\u0639|\u0648\u062d\u062f\u0629|\u0648\u062d\u062f\u0627\u062a|\u062d\u0628\u0629|\u062d\u0628\u0627\u062a|\u0632\u062c\u0627\u062c\u0629|\u0632\u062c\u0627\u062c\u0627\u062a|\u0645\u0646\u062a\u062c|\u0645\u0646\u062a\u062c\u0627\u062a|\u0639\u0644\u0628\u0629|\u0639\u0644\u0628|\u0642\u0627\u0631\u0648\u0631\u0629|\u0642\u0648\u0627\u0631\u064a\u0631)(?:\s*(?:\u0645\u062a\u0648\u0641\u0631|\u0645\u062a\u0648\u0641\u0631\u0629|\u0641\u064a \u0627\u0644\u0645\u062e\u0632\u0648\u0646))?/u,
    /\b(?:3andna|3anna|3ana|fama|famma|ba9i|baqi)\s+(\d+)\b/i,
    /\b(\d+)\s+(?:items?|units?|products?|pieces?|bottles?)\b/i,
  ]
  for (const pattern of patterns) {
    const match = normalized.match(pattern)
    const count = Number(match?.[1])
    if (Number.isSafeInteger(count)) return count
  }
  return null
}
/** Verify claim values only for source fields with deterministic comparisons. */
export function verifyClaimValue(claim, { products = [], offers = [], reply = null, language = 'en' } = {}) {
  if (claim.status === 'unsourced') return { value_check_status: 'not_applicable', source_status: 'unsourced' }
  if (claim.asserted_value == null || !String(claim.asserted_value).trim()) return { value_check_status: 'manual_review', source_status: 'unsourced' }

  if (claim.type === 'price') {
    const product = products.find((item) => item.id === claim.source_id && claim.source_table === 'products')
    if (!product || product.price == null || product.currency == null) return { value_check_status: 'manual_review', source_status: 'unsourced' }
    const value = parseMoney(claim.asserted_value)
    const mentions = extractMoneyMentions(reply || claim.text, product.currency)
    if (!value || mentions.length !== 1) return { value_check_status: 'manual_review', source_status: 'unsourced' }
    const textMatches = mentions.length === 1 && mentions[0].amount === value?.amount && mentions[0].currency === value?.currency
    const matches = value && textMatches && Number.isFinite(value.amount) && value.amount === Number(product.price) && value.currency === String(product.currency).toUpperCase()
    return { value_check_status: matches ? 'verified' : 'mismatch', source_status: matches ? 'sourced' : 'unsourced' }
  }

  if (claim.type === 'stock') {
    const product = products.find((item) => item.id === claim.source_id && claim.source_table === 'products')
    if (!product || product.stock_count == null) return { value_check_status: 'manual_review', source_status: 'unsourced' }
    const expected = Number(product.stock_count) > 0 ? 'in_stock' : 'out_of_stock'
    const normalized = normalizeText(claim.asserted_value).replace(/[ -]/g, '_')
    const text = reply || claim.text
    const textStatus = stockPolarity(text)
    if (!textStatus) return { value_check_status: 'manual_review', source_status: 'unsourced' }
    const matches = normalized === expected && textStatus === expected
    const statedCount = extractStockCount(text)
    const countMatches = statedCount == null || statedCount === Number(product.stock_count)
    return { value_check_status: matches && countMatches ? 'verified' : 'mismatch', source_status: matches && countMatches ? 'sourced' : 'unsourced' }
  }

  if (claim.type === 'discount') {
    const offer = offers.find((item) => item.id === claim.source_id && claim.source_table === 'approved_offers')
    if (!offer || !offer.discount) return { value_check_status: 'manual_review', source_status: 'unsourced' }
    const matches = normalizeText(claim.asserted_value) === normalizeText(offer.discount)
    const text = reply || claim.text
    const percentageInText = normalizeDigits(text).match(/\d+(?:[.,]\d+)?\s?%/)
    const percentageInValue = normalizeDigits(claim.asserted_value).match(/\d+(?:[.,]\d+)?\s?%/)
    if (matches && percentageInText && percentageInValue && percentageInText[0].replace(/\s/g, '') === percentageInValue[0].replace(/\s/g, '')) return { value_check_status: 'verified', source_status: 'sourced' }
    if (!matches || (percentageInText && percentageInValue && percentageInText[0].replace(/\s/g, '') !== percentageInValue[0].replace(/\s/g, ''))) return { value_check_status: 'mismatch', source_status: 'unsourced' }
    return { value_check_status: 'manual_review', source_status: 'unsourced' }
  }

  if (claim.type === 'date') {
    const offer = offers.find((item) => item.id === claim.source_id && claim.source_table === 'approved_offers')
    if (!offer) return { value_check_status: 'manual_review', source_status: 'unsourced' }
    const matchesSource = dateMatches(claim.asserted_value, offer.start_date) || dateMatches(claim.asserted_value, offer.end_date)
    if (!matchesSource) return { value_check_status: 'mismatch', source_status: 'unsourced' }
    const textMatches = replyContainsDate(reply || claim.text, claim.asserted_value, language)
    return { value_check_status: textMatches ? 'verified' : 'manual_review', source_status: textMatches ? 'sourced' : 'unsourced' }
  }

  return { value_check_status: 'manual_review', source_status: 'unsourced' }
}

export function verifyReplyClaimValues(claims = [], context = {}) {
  return claims.map((claim) => ({ ...claim, ...verifyClaimValue(claim, context) }))
}

/** Add a missing offer-end-date claim only when the reply explicitly includes that approved date. */
export function completeOfferEndDateClaims(replyDraft, offers = [], language = 'en') {
  const claims = [...(replyDraft.claims || [])]
  const addedClaims = []

  for (const offer of offers) {
    if (!offer?.id || !offer.end_date) continue
    const date = new Date(offer.end_date)
    if (!Number.isFinite(date.getTime())) continue
    const assertedValue = date.toISOString().slice(0, 10)
    const alreadyClaimed = claims.some((claim) => claim.type === 'date' && claim.source_table === 'approved_offers' && claim.source_id === offer.id)
    if (alreadyClaimed) continue

    const candidate = {
      text: `Offer end date: ${assertedValue}`,
      type: 'date',
      asserted_value: assertedValue,
      source_table: 'approved_offers',
      source_id: offer.id,
      status: 'sourced',
    }
    const check = verifyClaimValue(candidate, { offers, reply: replyDraft.text, language })
    if (check.value_check_status !== 'verified') continue
    claims.push(candidate)
    addedClaims.push(candidate)
  }

  return { claims, addedClaims }
}
