import { redirect } from 'next/navigation'
import { ensureProductsSyncToken } from '@/app/dashboard/profile/sync-token-actions'
import { BusinessProfileWizard } from '@/components/dashboard/business-profile-wizard'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { Badge } from '@/components/ui/badge'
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
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Task 1</Badge>
          <Badge variant="secondary">Business Profile</Badge>
        </div>
        <h1 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground">
          Teach the AI about your business
        </h1>
        <p className="max-w-2xl text-pretty text-muted-foreground">
          Complete this guided setup so Post Generator, Reply Bot, and Visual Studio can produce
          content that sounds like your business — not generic AI filler.
        </p>
      </section>

      {params.gate === '1' && (
        <section className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          <span className="text-lg leading-none">⚠️</span>
          <p className="text-amber-800 dark:text-amber-300">
            Complete your business profile first — this helps the AI generate content that actually
            sounds like your business.
          </p>
        </section>
      )}

      <BusinessProfileWizard profile={businessProfile} productsSyncToken={productsSyncToken} />
    </DashboardShell>
  )
}
