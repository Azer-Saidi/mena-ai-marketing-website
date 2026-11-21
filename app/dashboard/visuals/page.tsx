import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { getDashboardUser } from '@/lib/dashboard/auth'
import { requireCompleteBusinessProfile } from '@/lib/business-profile/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { redirect } from 'next/navigation'
import VisualsClient from './visuals-client'

export default async function VisualsPage() {
  const user = await getDashboardUser()

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/visuals')
  }

  await requireCompleteBusinessProfile('/dashboard/visuals')

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/visuals">
      <VisualsClient key={user?.id ?? 'local'} accountKey={user?.id ?? 'local'} />
    </DashboardShell>
  )
}
