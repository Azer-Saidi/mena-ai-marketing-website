import {
  findMenaCountryByCode,
  findMenaCountryByDialCode,
  findMenaCountryByName,
  MENA_COUNTRIES,
  type MenaCountry,
} from '@/lib/mena-countries'

export type ParsedWhatsAppNumber = {
  countryCode: string | null
  dialCode: string | null
  localNumber: string
}

export type WhatsAppValidationCode =
  | 'COUNTRY_REQUIRED'
  | 'INVALID_LENGTH'
  | 'INCOMPLETE'
  | 'INVALID'

export type WhatsAppValidationResult = {
  valid: boolean
  message: string | null
  code: WhatsAppValidationCode | null
  params?: Record<string, string>
}

export function stripLocalDigits(value: string): string {
  return value.replace(/\D/g, '')
}

export function formatWhatsAppE164(dialCode: string, localNumber: string): string {
  const digits = stripLocalDigits(localNumber)
  return `${dialCode}${digits}`
}

export function parseWhatsAppNumber(
  stored: string | null | undefined,
  countryHint?: string | null,
): ParsedWhatsAppNumber {
  const trimmed = stored?.trim() ?? ''
  if (!trimmed) {
    return { countryCode: null, dialCode: null, localNumber: '' }
  }

  const normalized = trimmed.startsWith('+') ? trimmed : `+${stripLocalDigits(trimmed)}`

  if (normalized.startsWith('+')) {
    for (const country of getCountriesByDialCodeLength()) {
      if (normalized.startsWith(country.dialCode)) {
        return {
          countryCode: country.code,
          dialCode: country.dialCode,
          localNumber: stripLocalDigits(normalized.slice(country.dialCode.length)),
        }
      }
    }
  }

  const digitsOnly = stripLocalDigits(trimmed)
  for (const country of getCountriesByDialCodeLength()) {
    const dialDigits = country.dialCode.slice(1)
    if (digitsOnly.startsWith(dialDigits) && digitsOnly.length > dialDigits.length) {
      return {
        countryCode: country.code,
        dialCode: country.dialCode,
        localNumber: digitsOnly.slice(dialDigits.length),
      }
    }
  }

  const hintedCountry = findMenaCountryByName(countryHint)
  if (hintedCountry) {
    return {
      countryCode: hintedCountry.code,
      dialCode: hintedCountry.dialCode,
      localNumber: digitsOnly,
    }
  }

  return {
    countryCode: null,
    dialCode: null,
    localNumber: digitsOnly,
  }
}

export function validateWhatsAppLocalNumber(
  country: MenaCountry | null,
  localNumber: string,
): WhatsAppValidationResult {
  const digits = stripLocalDigits(localNumber)

  if (!digits) {
    return { valid: true, message: null, code: null }
  }

  if (!country) {
    return {
      valid: false,
      message: 'Select a country code for your WhatsApp number.',
      code: 'COUNTRY_REQUIRED',
    }
  }

  if (digits.length < country.localDigitsMin || digits.length > country.localDigitsMax) {
    const rangeLabel =
      country.localDigitsMin === country.localDigitsMax
        ? `${country.localDigitsMin} digits`
        : `${country.localDigitsMin}–${country.localDigitsMax} digits`
    return {
      valid: false,
      message: `Enter a valid ${country.name} number (${rangeLabel} after ${country.dialCode}).`,
      code: 'INVALID_LENGTH',
      params: {
        country: country.name,
        range: rangeLabel,
        dialCode: country.dialCode,
      },
    }
  }

  return { valid: true, message: null, code: null }
}

export function validateWhatsAppNumber(
  stored: string | null | undefined,
  countryHint?: string | null,
): WhatsAppValidationResult {
  const trimmed = stored?.trim() ?? ''
  if (!trimmed) {
    return { valid: true, message: null, code: null }
  }

  const parsed = parseWhatsAppNumber(trimmed, countryHint)
  const country =
    findMenaCountryByCode(parsed.countryCode) ??
    findMenaCountryByDialCode(parsed.dialCode) ??
    findMenaCountryByName(countryHint)

  const localValidation = validateWhatsAppLocalNumber(country, parsed.localNumber)
  if (!localValidation.valid) {
    return localValidation
  }

  if (!parsed.dialCode || !parsed.localNumber) {
    return {
      valid: false,
      message: 'Enter a complete WhatsApp number with country code.',
      code: 'INCOMPLETE',
    }
  }

  return { valid: true, message: null, code: null }
}

export function normalizeWhatsAppNumber(
  countryCode: string | null | undefined,
  localNumber: string,
): { e164: string | null; error: string | null } {
  const digits = stripLocalDigits(localNumber)
  if (!digits) {
    return { e164: null, error: null }
  }

  const country = findMenaCountryByCode(countryCode)
  const validation = validateWhatsAppLocalNumber(country, digits)
  if (!validation.valid || !country) {
    return { e164: null, error: validation.message ?? 'Invalid WhatsApp number.' }
  }

  return { e164: formatWhatsAppE164(country.dialCode, digits), error: null }
}

function getCountriesByDialCodeLength() {
  return [...MENA_COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length)
}
