'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type {
  BusinessProfileFormState,
  PostingFrequency,
  PriceRange,
  PrimaryLanguage,
} from '@/lib/business-profile/types'
import { isBusinessProfileComplete } from '@/lib/business-profile/completion'
import { AI_CONTEXT_FIELD_LIMITS } from '@/lib/ai/context-limits.mjs'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import {
  formatWhatsAppE164,
  normalizeWhatsAppNumber,
  parseWhatsAppNumber,
  validateWhatsAppNumber,
} from '@/lib/phone/whatsapp-number'

const LOGO_BUCKET = 'business-logos'
const MAX_LOGO_BYTES = 5 * 1024 * 1024
const ALLOWED_LOGO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

function value(formData: FormData, key: string) {
  const input = formData.get(key)
  return typeof input === 'string' ? input.trim() : ''
}

function optionalEnum<T extends string>(raw: string, allowed: readonly T[]): T | null {
  return allowed.includes(raw as T) ? (raw as T) : null
}

async function uploadLogo(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  logoFile: File,
): Promise<{ url: string | null; error: string | null }> {
  if (!ALLOWED_LOGO_TYPES.has(logoFile.type)) {
    return { url: null, error: 'Logo must be a JPEG, PNG, WebP, or GIF image.' }
  }

  if (logoFile.size > MAX_LOGO_BYTES) {
    return { url: null, error: 'Logo must be 5 MB or smaller.' }
  }

  const extension = logoFile.type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'png'
  const objectPath = `${userId}/logo-${Date.now()}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from(LOGO_BUCKET)
    .upload(objectPath, logoFile, {
      upsert: true,
      contentType: logoFile.type,
    })

  if (uploadError) {
    return { url: null, error: uploadError.message }
  }

  const { data } = supabase.storage.from(LOGO_BUCKET).getPublicUrl(objectPath)
  return { url: data.publicUrl, error: null }
}

function resolveWhatsAppNumber(formData: FormData): { number: string; error: string | null } {
  const profileCountry = value(formData, 'country')
  const fromParts = normalizeWhatsAppNumber(
    value(formData, 'whatsapp_country_code'),
    value(formData, 'whatsapp_local_number'),
  )

  if (fromParts.error) {
    return { number: '', error: fromParts.error }
  }

  if (fromParts.e164) {
    return { number: fromParts.e164, error: null }
  }

  const existing = value(formData, 'whatsapp_number')
  if (!existing) {
    return { number: '', error: null }
  }

  const validation = validateWhatsAppNumber(existing, profileCountry)
  if (!validation.valid) {
    return { number: '', error: validation.message ?? 'Invalid WhatsApp number.' }
  }

  const parsed = parseWhatsAppNumber(existing, profileCountry)
  if (parsed.dialCode && parsed.localNumber) {
    return { number: formatWhatsAppE164(parsed.dialCode, parsed.localNumber), error: null }
  }

  return { number: existing, error: null }
}

export async function saveBusinessProfile(
  _prevState: BusinessProfileFormState,
  formData: FormData,
): Promise<BusinessProfileFormState> {
  const oversizedContextField = Object.entries(AI_CONTEXT_FIELD_LIMITS.profile).find(
    ([field, limit]) => value(formData, field).length > limit,
  )
  if (oversizedContextField) {
    return {
      status: 'error',
      message: null,
      messageKey: 'form.wizard.error.aiContextTooLong',
    }
  }

  if (!isSupabaseConfigured) {
    return { status: 'error', message: 'Supabase is not configured yet.', messageKey: 'form.wizard.error.supabase' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?next=/dashboard/profile')
  }

  const existingLogoUrl = value(formData, 'logo_url')
  const logoFile = formData.get('logo')
  let logoUrl = existingLogoUrl || null

  if (logoFile instanceof File && logoFile.size > 0) {
    const uploadResult = await uploadLogo(supabase, user.id, logoFile)
    if (uploadResult.error) {
      return { status: 'error', message: uploadResult.error }
    }
    logoUrl = uploadResult.url
  }

  const primaryLanguage =
    optionalEnum<PrimaryLanguage>(value(formData, 'primary_language'), ['ar', 'en', 'fr']) ?? 'ar'
  const retentionValue = Number(value(formData, 'customer_message_retention_days') || 30)
  const messageRetentionDays = Number.isFinite(retentionValue) ? Math.min(365, Math.max(1, retentionValue)) : 30

  const whatsappResult = resolveWhatsAppNumber(formData)
  if (whatsappResult.error) {
    return { status: 'error', message: whatsappResult.error }
  }

  const payload = {
    user_id: user.id,
    business_name: value(formData, 'business_name'),
    industry: value(formData, 'industry'),
    country: value(formData, 'country'),
    first_day_of_week: (value(formData, 'first_day_of_week') === '0' ? 0 : 1) as 0 | 1,
    customer_message_retention_days: messageRetentionDays,
    city: value(formData, 'city'),
    target_customers: value(formData, 'target_customers'),
    brand_tone: value(formData, 'brand_tone'),
    primary_language: primaryLanguage,
    arabic_dialect: value(formData, 'arabic_dialect'),
    whatsapp_number: whatsappResult.number,
    instagram_handle: value(formData, 'instagram_handle'),
    facebook_page: value(formData, 'facebook_page'),
    tiktok_handle: value(formData, 'tiktok_handle'),
    logo_url: logoUrl,
    currency: value(formData, 'currency'),
    price_range: optionalEnum<PriceRange>(value(formData, 'price_range'), [
      'budget',
      'mid_range',
      'premium',
    ]),
    posting_frequency: optionalEnum<PostingFrequency>(value(formData, 'posting_frequency'), [
      'daily',
      'few_times_week',
      'weekly',
    ]),
    operating_hours: value(formData, 'operating_hours'),
    avoid_mentioning: value(formData, 'avoid_mentioning'),
    sheet_url: value(formData, 'sheet_url'),
    business_description: value(formData, 'business_description'),
    updated_at: new Date().toISOString(),
  }

  const { data: existingProfile, error: lookupError } = await supabase
    .from('business_profiles')
    .select('id')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (lookupError) {
    return {
      status: 'error',
      message: `Could not load your saved profile: ${lookupError.message}`,
      messageKey: 'form.wizard.error.loadFailed',
    }
  }

  const saveQuery = existingProfile?.id
    ? supabase.from('business_profiles').update(payload).eq('id', existingProfile.id)
    : supabase.from('business_profiles').insert(payload)

  const { error: saveError } = await saveQuery

  if (saveError) {
    return {
      status: 'error',
      message: `Could not save your business profile: ${saveError.message}`,
      messageKey: 'form.wizard.error.saveFailed',
    }
  }

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/profile')
  revalidatePath('/dashboard/post-generator')
  revalidatePath('/dashboard/reply-bot')
  revalidatePath('/dashboard/visuals')

  const intent = value(formData, 'wizard_intent')

  if (intent === 'complete') {
    if (!isBusinessProfileComplete(payload)) {
      return {
        status: 'error',
        message: 'Complete all required profile fields before finishing setup.',
        messageKey: 'form.wizard.error.incomplete',
      }
    }

    return {
      status: 'complete',
      message: 'Your business profile is ready. AI features are now unlocked.',
      messageKey: 'form.wizard.complete.message',
    }
  }

  return {
    status: 'success',
    message: 'Progress saved.',
    messageKey: 'form.wizard.saved',
  }
}
