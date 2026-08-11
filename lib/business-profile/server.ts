import { redirect } from 'next/navigation'
import { isBusinessProfileComplete } from '@/lib/business-profile/completion'
import { BUSINESS_PROFILE_SELECT, type BusinessProfile } from '@/lib/business-profile/types'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export async function getBusinessProfileForUser(userId: string): Promise<BusinessProfile | null> {
  if (!isSupabaseConfigured) return null

  const supabase = await createClient()
  const { data } = await supabase
    .from('business_profiles')
    .select(BUSINESS_PROFILE_SELECT)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return (data as BusinessProfile | null) ?? null
}

export async function requireCompleteBusinessProfile(nextPath: string) {
  if (!isSupabaseConfigured) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`)
  }

  const profile = await getBusinessProfileForUser(user.id)
  if (!isBusinessProfileComplete(profile)) {
    redirect('/dashboard/profile?gate=1')
  }
}
