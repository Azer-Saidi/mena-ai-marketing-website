import type { TranslationKey } from '@/lib/i18n'

/** Internal values stored in DB; labels resolved via i18n at render time. */
export const WIZARD_FIELD_KEYS = {
  business_name: 'form.wizard.field.businessName',
  industry: 'form.wizard.field.industry',
  country: 'form.wizard.field.country',
  primary_language: 'form.wizard.field.primaryLanguage',
  business_description: 'form.wizard.field.businessDescription',
} as const satisfies Record<string, TranslationKey>

export type WizardFieldId = keyof typeof WIZARD_FIELD_KEYS

export const WIZARD_BRAND_TONES = [
  { value: 'friendly', key: 'form.option.tone.friendly' as TranslationKey },
  { value: 'professional', key: 'form.option.tone.professional' as TranslationKey },
  { value: 'luxury', key: 'form.wizard.option.brandTone.luxury' as TranslationKey },
  { value: 'playful', key: 'form.wizard.option.brandTone.playful' as TranslationKey },
  { value: 'persuasive', key: 'form.option.tone.persuasive' as TranslationKey },
] as const

export const WIZARD_LANGUAGES = [
  { value: 'ar', key: 'form.wizard.option.language.ar' as TranslationKey },
  { value: 'en', key: 'form.wizard.option.language.en' as TranslationKey },
  { value: 'fr', key: 'form.wizard.option.language.fr' as TranslationKey },
] as const

export const WIZARD_DIALECTS = [
  { value: 'maghrebi', key: 'form.option.dialect.maghrebi' as TranslationKey },
  { value: 'egyptian', key: 'form.option.dialect.egyptian' as TranslationKey },
  { value: 'khaleeji', key: 'form.option.dialect.khaleeji' as TranslationKey },
  { value: 'levantine', key: 'form.option.dialect.levantine' as TranslationKey },
  { value: 'msa', key: 'form.wizard.option.dialect.msa' as TranslationKey },
] as const

export const WIZARD_PRICE_RANGES = [
  { value: 'budget', key: 'form.wizard.option.priceRange.budget' as TranslationKey },
  { value: 'mid_range', key: 'form.wizard.option.priceRange.mid_range' as TranslationKey },
  { value: 'premium', key: 'form.wizard.option.priceRange.premium' as TranslationKey },
] as const

export const WIZARD_POSTING_FREQUENCIES = [
  { value: 'daily', key: 'form.wizard.option.postingFrequency.daily' as TranslationKey },
  { value: 'few_times_week', key: 'form.wizard.option.postingFrequency.few_times_week' as TranslationKey },
  { value: 'weekly', key: 'form.wizard.option.postingFrequency.weekly' as TranslationKey },
] as const

export const WIZARD_CURRENCY_CODES = [
  'TND', 'MAD', 'DZD', 'EGP', 'SAR', 'AED', 'QAR', 'KWD', 'BHD', 'OMR', 'JOD', 'LBP', 'IQD', 'USD', 'EUR',
] as const

export function wizardCurrencyKey(code: string): TranslationKey {
  return `form.wizard.option.currency.${code}` as TranslationKey
}
