'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type {
  BusinessProfileFormState,
  PostingFrequency,
  PriceRange,
  PrimaryLanguage,
} from '@/lib/business-profile/types'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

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

export async function saveBusinessProfile(
  _prevState: BusinessProfileFormState,
  formData: FormData,
): Promise<BusinessProfileFormState> {
  if (!isSupabaseConfigured) {
    return { status: 'error', message: 'Supabase is not configured yet.' }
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

  const payload = {
    user_id: user.id,
    business_name: value(formData, 'business_name'),
    industry: value(formData, 'industry'),
    country: value(formData, 'country'),
    city: value(formData, 'city'),
    target_customers: value(formData, 'target_customers'),
    brand_tone: value(formData, 'brand_tone'),
    primary_language: primaryLanguage,
    arabic_dialect: value(formData, 'arabic_dialect'),
    whatsapp_number: value(formData, 'whatsapp_number'),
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

  const { error } = await supabase.from('business_profiles').upsert(payload, {
    onConflict: 'user_id',
  })

  if (error) {
    return { status: 'error', message: error.message }
  }

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/profile')

  return {
    status: 'success',
    message: 'Business profile saved. Future AI drafts will use this context.',
  }
}
