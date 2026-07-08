import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { PostGeneratorForm } from '@/components/dashboard/post-generator-form'
import { requireCompleteBusinessProfile } from '@/lib/business-profile/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { redirect } from 'next/navigation'

export default async function PostGeneratorPage() {
  const supabase = isSupabaseConfigured ? await createClient() : null
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } }

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/post-generator')
  }

  await requireCompleteBusinessProfile('/dashboard/post-generator')

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/post-generator">
      <PostGeneratorForm />
    </DashboardShell>
  )
}
