import { redirect } from 'next/navigation'
import { ensureProductsSyncToken } from '@/app/dashboard/profile/sync-token-actions'
import { BusinessProfileWizard } from '@/components/dashboard/business-profile-wizard'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { ProfilePageIntro } from '@/components/dashboard/profile-page-intro'
import { BUSINESS_PROFILE_SELECT } from '@/lib/business-profile/types'
import type { BusinessProfile } from '@/lib/business-profile/types'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export default async function BusinessProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ gate?: string }>
}) {
  const params = await searchParams
  const supabase = isSupabaseConfigured ? await createClient() : null
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } }

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/profile')
  }

  const { data: profile } = supabase && user
    ? await supabase
        .from('business_profiles')
        .select(BUSINESS_PROFILE_SELECT)
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null }

  const productsSyncToken = user ? await ensureProductsSyncToken() : null
  const businessProfile = (profile as BusinessProfile | null) ?? null

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/profile">
      <ProfilePageIntro showGate={params.gate === '1'} />
      <BusinessProfileWizard profile={businessProfile} productsSyncToken={productsSyncToken} />
    </DashboardShell>
  )
}
