const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu
const ORDER_REFERENCE_PATTERNS = [
  /\b(?:order|commande|référence|reference|réf\.?|ref)\s*(?:(?:number|no\.?|n°|#)\s*)?[:#-]?\s*(?=[A-Z0-9-]*\d)[A-Z0-9][A-Z0-9-]{2,}\b/giu,
  /(?:رقم\s*الطلب|رقم\s*commande|r9m\s*(?:commande|order))\s*[:#-]?\s*(?=[A-Z0-9-]*\d)[A-Z0-9][A-Z0-9-]{2,}/giu,
]
const ADDRESS_PATTERNS = [
  /((?:my|delivery|home)\s+address(?:\s+is)?\s*[:,-]?\s*)([^.!?؟\n]+)/giu,
  /((?:mon\s+adresse(?:\s+de\s+livraison)?|adresse(?:\s+de\s+livraison)?)(?:\s+est)?\s*[:,-]?\s*)([^.!?؟\n]+)/giu,
  /((?:عنواني|عنوان\s+التوصيل|العنوان)(?:\s*هو)?\s*[:：،,-]?\s*)([^.!?؟\n]+)/gu,
  /((?:3onwen(?:i)?|n3ich\s+fi|neskon\s+fi)\s*[:,-]?\s*)([^.!?؟\n]+)/giu,
]
const PHONE_PATTERN = /(?<![\p{L}\p{N}])\+?[\d\u0660-\u0669\u06f0-\u06f9][\d\u0660-\u0669\u06f0-\u06f9\s().-]{6,}[\d\u0660-\u0669\u06f0-\u06f9](?![\p{L}\p{N}])/gu
const PHONE_LABEL_PATTERN = /(?:phone|mobile|telephone|téléphone|tel\.?|portable|gsm|num(?:éro|ero)?|r9m(?:\s+tel)?|هاتف|تليفون|رقم\s*(?:الهاتف|التليفون))/iu

function normalizeDigits(value) {
  return value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => {
    const code = digit.charCodeAt(0)
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660)
  })
}

function replaceMatches(text, pattern, placeholder, categories) {
  return text.replace(pattern, () => {
    categories.add(placeholder.slice(1, -1).toLowerCase())
    return placeholder
  })
}

function redactPhoneNumbers(text, categories) {
  const normalized = normalizeDigits(text)
  const matches = [...normalized.matchAll(PHONE_PATTERN)]
  let result = text
  for (const match of matches.reverse()) {
    const value = match[0]
    const digits = value.replace(/\D/gu, '')
    const precedingText = normalized.slice(Math.max(0, match.index - 32), match.index)
    const looksLikeDate = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(value.trim()) || /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(value.trim())
    const hasInternationalPrefix = value.trimStart().startsWith('+')
    const hasPhoneLabel = PHONE_LABEL_PATTERN.test(precedingText)
    const looksLikeTunisianMobile = digits.length === 8 && /^[24579]/.test(digits) && /[\s().-]/u.test(value)
    if (digits.length < 8 || digits.length > 15 || looksLikeDate || !(hasInternationalPrefix || hasPhoneLabel || looksLikeTunisianMobile)) continue
    result = `${result.slice(0, match.index)}[PHONE_REDACTED]${result.slice(match.index + value.length)}`
    categories.add('phone_redacted')
  }
  return result
}

/** Remove common personal identifiers before any prompt is sent to a model. */
export function redactSensitiveText(input) {
  const categories = new Set()
  let text = String(input ?? '')
  text = replaceMatches(text, EMAIL_PATTERN, '[EMAIL_REDACTED]', categories)
  for (const pattern of ORDER_REFERENCE_PATTERNS) {
    text = replaceMatches(text, pattern, '[ORDER_REFERENCE_REDACTED]', categories)
  }
  for (const pattern of ADDRESS_PATTERNS) {
    text = text.replace(pattern, (_match, label) => {
      categories.add('address_redacted')
      return `${label}[ADDRESS_REDACTED]`
    })
  }
  text = redactPhoneNumbers(text, categories)
  return { text, redactedCategories: [...categories] }
}

export const redactCustomerText = redactSensitiveText
