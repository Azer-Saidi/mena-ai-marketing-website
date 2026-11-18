import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { ReplyBotForm } from '@/components/dashboard/reply-bot-form'
import { requireCompleteBusinessProfile } from '@/lib/business-profile/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { redirect } from 'next/navigation'

export default async function ReplyBotPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const { product } = await searchParams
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
      <DashboardPageHeader
        icon="reply"
        iconClassName="size-5 text-blue-600 dark:text-blue-400"
        iconBgClassName="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-500/5"
        titleKey="form.page.replyBot.title"
        descriptionKey="form.page.replyBot.desc"
      />
      <ReplyBotForm initialProductId={product} />
    </DashboardShell>
  )
}
