import type { TranslationKey } from '@/lib/i18n'

/** Internal API values sent to backend; labels come from i18n keys. */
export const POST_PLATFORMS = [
  { value: 'Instagram', key: 'form.option.platform.instagram' as TranslationKey },
  { value: 'Facebook', key: 'form.option.platform.facebook' as TranslationKey },
  { value: 'WhatsApp Status', key: 'form.option.platform.whatsapp' as TranslationKey },
] as const

export const POST_TONES = [
  { value: 'Professional', key: 'form.option.tone.professional' as TranslationKey },
  { value: 'Friendly', key: 'form.option.tone.friendly' as TranslationKey },
  { value: 'Witty', key: 'form.option.tone.witty' as TranslationKey },
  { value: 'Persuasive', key: 'form.option.tone.persuasive' as TranslationKey },
  { value: 'Promotional', key: 'form.option.tone.promotional' as TranslationKey },
] as const

export const POST_LENGTHS = [
  { value: 'Short', key: 'form.option.length.short' as TranslationKey },
  { value: 'Medium', key: 'form.option.length.medium' as TranslationKey },
  { value: 'Long', key: 'form.option.length.long' as TranslationKey },
] as const

export const CONTENT_LANGUAGES = [
  { value: 'Arabic', key: 'form.option.lang.arabic' as TranslationKey, code: 'ar' as const },
  { value: 'English', key: 'form.option.lang.english' as TranslationKey, code: 'en' as const },
  { value: 'French', key: 'form.option.lang.french' as TranslationKey, code: 'fr' as const },
] as const

export const ARABIC_DIALECTS = [
  { value: 'Egyptian', key: 'form.option.dialect.egyptian' as TranslationKey },
  { value: 'Khaleeji', key: 'form.option.dialect.khaleeji' as TranslationKey },
  { value: 'Maghrebi', key: 'form.option.dialect.maghrebi' as TranslationKey },
  { value: 'Levantine', key: 'form.option.dialect.levantine' as TranslationKey },
] as const

export const REPLY_TONES = [
  { value: 'Friendly', key: 'form.option.tone.friendly' as TranslationKey },
  { value: 'Professional', key: 'form.option.tone.professional' as TranslationKey },
  { value: 'Casual', key: 'form.option.tone.casual' as TranslationKey },
  { value: 'Apologetic', key: 'form.option.tone.apologetic' as TranslationKey },
  { value: 'Persuasive', key: 'form.option.tone.persuasive' as TranslationKey },
] as const

export const WIZARD_STEP_KEYS = [
  {
    id: 'identity' as const,
    labelKey: 'form.wizard.step.identity.label' as TranslationKey,
    descKey: 'form.wizard.step.identity.desc' as TranslationKey,
  },
  {
    id: 'contact' as const,
    labelKey: 'form.wizard.step.contact.label' as TranslationKey,
    descKey: 'form.wizard.step.contact.desc' as TranslationKey,
  },
  {
    id: 'voice' as const,
    labelKey: 'form.wizard.step.voice.label' as TranslationKey,
    descKey: 'form.wizard.step.voice.desc' as TranslationKey,
  },
  {
    id: 'wrap-up' as const,
    labelKey: 'form.wizard.step.wrapUp.label' as TranslationKey,
    descKey: 'form.wizard.step.wrapUp.desc' as TranslationKey,
  },
]
