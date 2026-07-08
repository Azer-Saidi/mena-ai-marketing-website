import { MessageSquareText } from 'lucide-react'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { ReplyBotForm } from '@/components/dashboard/reply-bot-form'
import { requireCompleteBusinessProfile } from '@/lib/business-profile/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { redirect } from 'next/navigation'

export default async function ReplyBotPage() {
  const supabase = isSupabaseConfigured ? await createClient() : null
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } }

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/reply-bot')
  }

  await requireCompleteBusinessProfile('/dashboard/reply-bot')

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/reply-bot">
      <section className="grid gap-2">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-500/5">
            <MessageSquareText className="size-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
              AI Reply Bot
            </h1>
            <p className="text-muted-foreground">
              Paste customer inquiries to generate context-aware Arabic & English response options instantly.
            </p>
          </div>
        </div>
      </section>

      <ReplyBotForm />
    </DashboardShell>
  )
}
