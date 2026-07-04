import { Inbox } from 'lucide-react'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { InboxView } from '@/components/dashboard/inbox-view'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { redirect } from 'next/navigation'

export default async function InboxPage() {
  const supabase = isSupabaseConfigured ? await createClient() : null
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } }

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/inbox')
  }

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/inbox">
      <section className="grid gap-2">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-violet-500/5">
            <Inbox className="size-5 text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
              Client Inbox
            </h1>
            <p className="text-muted-foreground">
              Manage saved customer conversations, search records, and edit AI replies for CRM organization.
            </p>
          </div>
        </div>
      </section>

      <InboxView />
    </DashboardShell>
  )
}
