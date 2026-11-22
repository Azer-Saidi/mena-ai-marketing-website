import type { TranslationKey } from '@/lib/i18n'

export type PriceRange = 'budget' | 'mid_range' | 'premium'
export type PostingFrequency = 'daily' | 'few_times_week' | 'weekly'
export type PrimaryLanguage = 'ar' | 'en' | 'fr'

export type BusinessProfile = {
  business_name: string | null
  industry: string | null
  country: string | null
  first_day_of_week: 0 | 1 | null
  customer_message_retention_days: number | null
  city: string | null
  target_customers: string | null
  brand_tone: string | null
  primary_language: PrimaryLanguage | null
  arabic_dialect: string | null
  whatsapp_number: string | null
  instagram_handle: string | null
  facebook_page: string | null
  tiktok_handle: string | null
  logo_url: string | null
  currency: string | null
  price_range: PriceRange | null
  posting_frequency: PostingFrequency | null
  operating_hours: string | null
  avoid_mentioning: string | null
  sheet_url: string | null
  last_synced_at: string | null
  business_description: string | null
}

export type BusinessProfileFormState = {
  status: 'idle' | 'success' | 'complete' | 'error'
  message: string | null
  messageKey?: TranslationKey | null
}

export const BUSINESS_PROFILE_SELECT =
  'business_name, industry, country, first_day_of_week, customer_message_retention_days, city, target_customers, brand_tone, primary_language, arabic_dialect, whatsapp_number, instagram_handle, facebook_page, tiktok_handle, logo_url, currency, price_range, posting_frequency, operating_hours, avoid_mentioning, sheet_url, last_synced_at, business_description'
