import { redirect } from 'next/navigation'
import { BusinessProfileForm } from '@/components/dashboard/business-profile-form'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { Badge } from '@/components/ui/badge'
import { BUSINESS_PROFILE_SELECT } from '@/lib/business-profile/types'
import type { BusinessProfile } from '@/lib/business-profile/types'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export default async function BusinessProfilePage() {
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
        .maybeSingle()
    : { data: null }

  const businessProfile = (profile as BusinessProfile | null) ?? null

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/profile">
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Task 1</Badge>
          <Badge variant="secondary">Business Profile</Badge>
        </div>
        <h1 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground">
          Teach the AI about your business
        </h1>
        <p className="max-w-2xl text-pretty text-muted-foreground">
          This profile becomes the context for post generation, reply suggestions, weekly
          digest ideas, and future automations. Complete each section to unlock sharper AI output.
        </p>
      </section>

      <BusinessProfileForm profile={businessProfile} />
    </DashboardShell>
  )
}
