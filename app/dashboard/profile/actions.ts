'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

function value(formData: FormData, key: string) {
  const input = formData.get(key)
  return typeof input === 'string' ? input.trim() : ''
}

export async function saveBusinessProfile(formData: FormData) {
  if (!isSupabaseConfigured) {
    redirect('/dashboard/profile?message=supabase-not-configured')
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?next=/dashboard/profile')
  }

  const payload = {
    user_id: user.id,
    business_name: value(formData, 'business_name'),
    industry: value(formData, 'industry'),
    country: value(formData, 'country'),
    city: value(formData, 'city'),
    target_customers: value(formData, 'target_customers'),
    brand_tone: value(formData, 'brand_tone'),
    primary_language: value(formData, 'primary_language') || 'ar',
    arabic_dialect: value(formData, 'arabic_dialect'),
    whatsapp_number: value(formData, 'whatsapp_number'),
    instagram_handle: value(formData, 'instagram_handle'),
    facebook_page: value(formData, 'facebook_page'),
    business_description: value(formData, 'business_description'),
    updated_at: new Date().toISOString(),
  }

  const { error } = await supabase.from('business_profiles').upsert(payload, {
    onConflict: 'user_id',
  })

  if (error) {
    redirect(`/dashboard/profile?message=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/profile')
  redirect('/dashboard/profile?message=saved')
}
