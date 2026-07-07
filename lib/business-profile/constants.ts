import type { BusinessProfile } from '@/lib/business-profile/types'

export const CURRENCIES = [
  ['TND', 'TND — Tunisian Dinar'],
  ['MAD', 'MAD — Moroccan Dirham'],
  ['DZD', 'DZD — Algerian Dinar'],
  ['EGP', 'EGP — Egyptian Pound'],
  ['SAR', 'SAR — Saudi Riyal'],
  ['AED', 'AED — UAE Dirham'],
  ['QAR', 'QAR — Qatari Riyal'],
  ['KWD', 'KWD — Kuwaiti Dinar'],
  ['BHD', 'BHD — Bahraini Dinar'],
  ['OMR', 'OMR — Omani Rial'],
  ['JOD', 'JOD — Jordanian Dinar'],
  ['LBP', 'LBP — Lebanese Pound'],
  ['IQD', 'IQD — Iraqi Dinar'],
  ['USD', 'USD — US Dollar'],
  ['EUR', 'EUR — Euro'],
] as const

export const COUNTRY_CURRENCY: Record<string, string> = {
  tunisia: 'TND',
  morocco: 'MAD',
  algeria: 'DZD',
  egypt: 'EGP',
  'saudi arabia': 'SAR',
  uae: 'AED',
  'united arab emirates': 'AED',
  qatar: 'QAR',
  kuwait: 'KWD',
  bahrain: 'BHD',
  oman: 'OMR',
  jordan: 'JOD',
  lebanon: 'LBP',
  iraq: 'IQD',
  libya: 'LYD',
  sudan: 'SDG',
  yemen: 'YER',
  syria: 'SYP',
  palestine: 'ILS',
}

export function suggestCurrencyForCountry(country: string): string | null {
  const normalized = country.trim().toLowerCase()
  if (!normalized) return null
  return COUNTRY_CURRENCY[normalized] ?? null
}

export const PRICE_RANGE_OPTIONS = [
  ['budget', 'Budget'],
  ['mid_range', 'Mid-range'],
  ['premium', 'Premium'],
] as const

export const POSTING_FREQUENCY_OPTIONS = [
  ['daily', 'Daily'],
  ['few_times_week', 'A few times a week'],
  ['weekly', 'Weekly'],
] as const

export const BRAND_TONE_OPTIONS = [
  ['friendly', 'Friendly'],
  ['professional', 'Professional'],
  ['luxury', 'Luxury'],
  ['playful', 'Playful'],
  ['persuasive', 'Persuasive'],
] as const

export const LANGUAGE_OPTIONS = [
  ['ar', 'Arabic'],
  ['en', 'English'],
  ['fr', 'French'],
] as const

export const DIALECT_OPTIONS = [
  ['maghrebi', 'Maghrebi'],
  ['egyptian', 'Egyptian'],
  ['khaleeji', 'Khaleeji'],
  ['levantine', 'Levantine'],
  ['msa', 'Modern Standard Arabic'],
] as const

export type ProfileSectionId = 'identity' | 'contact' | 'voice' | 'inventory'

export type ProfileSectionDefinition = {
  id: ProfileSectionId
  title: string
  description: string
  fieldKeys: (keyof BusinessProfile)[]
}

export const PROFILE_SECTIONS: ProfileSectionDefinition[] = [
  {
    id: 'identity',
    title: 'Identity',
    description: 'Who you are and where customers find you locally.',
    fieldKeys: ['business_name', 'industry', 'logo_url', 'country', 'city'],
  },
  {
    id: 'contact',
    title: 'Contact & channels',
    description: 'How customers reach you and where you publish content.',
    fieldKeys: ['whatsapp_number', 'instagram_handle', 'facebook_page', 'tiktok_handle'],
  },
  {
    id: 'voice',
    title: 'Voice & audience',
    description: 'Language, tone, and positioning for AI-generated content.',
    fieldKeys: [
      'primary_language',
      'arabic_dialect',
      'brand_tone',
      'target_customers',
      'currency',
      'price_range',
      'posting_frequency',
      'operating_hours',
      'avoid_mentioning',
    ],
  },
  {
    id: 'inventory',
    title: 'Products & inventory',
    description: 'What you sell and optional product data sources.',
    fieldKeys: ['business_description', 'sheet_url'],
  },
]

export const TRACKED_PROFILE_FIELDS: (keyof BusinessProfile)[] = PROFILE_SECTIONS.flatMap(
  (section) => section.fieldKeys,
)

function isFieldComplete(profile: Partial<BusinessProfile>, key: keyof BusinessProfile): boolean {
  const value = profile[key]
  if (typeof value === 'string') return value.trim().length > 0
  return value != null
}

export function getSectionCompletion(
  profile: Partial<BusinessProfile>,
  section: ProfileSectionDefinition,
) {
  const completed = section.fieldKeys.filter((key) => isFieldComplete(profile, key)).length
  return { completed, total: section.fieldKeys.length }
}

export function getOverallCompletion(profile: Partial<BusinessProfile>) {
  const completed = TRACKED_PROFILE_FIELDS.filter((key) => isFieldComplete(profile, key)).length
  return { completed, total: TRACKED_PROFILE_FIELDS.length }
}

export function formatLastSynced(lastSyncedAt: string | null | undefined): string {
  if (!lastSyncedAt) return 'Not connected yet'
  const date = new Date(lastSyncedAt)
  if (Number.isNaN(date.getTime())) return 'Not connected yet'
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}
