import { redirect } from 'next/navigation'
import { CampaignBriefs } from '@/components/dashboard/campaign-briefs'
import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { getDashboardUser } from '@/lib/dashboard/auth'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export default async function CampaignsPage() {
  const user = await getDashboardUser()
  if (isSupabaseConfigured && !user) redirect('/login?next=/dashboard/campaigns')

  return <DashboardShell userEmail={user?.email} activePath="/dashboard/campaigns">
    <DashboardPageHeader icon="campaigns" titleKey="dash.nav.campaigns" descriptionKey="campaigns.description" />
    <CampaignBriefs />
  </DashboardShell>
}
