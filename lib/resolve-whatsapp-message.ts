import type { TranslationKey } from '@/lib/i18n'
import type { WhatsAppValidationCode } from '@/lib/phone/whatsapp-number'

const CODE_TO_KEY: Record<WhatsAppValidationCode, TranslationKey> = {
  COUNTRY_REQUIRED: 'form.whatsapp.error.countryRequired',
  INVALID_LENGTH: 'form.whatsapp.error.invalidLength',
  INCOMPLETE: 'form.whatsapp.error.incomplete',
  INVALID: 'form.whatsapp.error.invalid',
}

type TranslateFn = (key: TranslationKey, params?: Record<string, string>) => string

export function resolveWhatsAppMessage(
  code: WhatsAppValidationCode | null | undefined,
  params: Record<string, string> | undefined,
  t: TranslateFn,
  fallback?: string | null,
): string | null {
  if (code) {
    return t(CODE_TO_KEY[code], params)
  }
  return fallback ?? null
}
