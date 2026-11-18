import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { InboxView } from '@/components/dashboard/inbox-view'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { redirect } from 'next/navigation'

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>
}) {
  const params = await searchParams
  const supabase = isSupabaseConfigured ? await createClient() : null
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } }

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/inbox')
  }

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/inbox">
      <DashboardPageHeader
        icon="inbox"
        iconClassName="size-5 text-violet-600 dark:text-violet-400"
        iconBgClassName="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-violet-500/5"
        titleKey="form.page.inbox.title"
        descriptionKey="form.page.inbox.desc"
      />
      <InboxView initialFilter={params.filter} />
    </DashboardShell>
  )
}
