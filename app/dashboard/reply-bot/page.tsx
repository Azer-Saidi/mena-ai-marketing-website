import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { ReplyBotForm } from '@/components/dashboard/reply-bot-form'
import { getBusinessProfileForUser, requireCompleteBusinessProfile } from '@/lib/business-profile/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { suggestCurrencyForCountry } from '@/lib/business-profile/constants'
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
  const profile = user ? await getBusinessProfileForUser(user.id) : null
  const countryCode = profile?.country?.trim().toUpperCase() || 'TN'
  const region = ({ TUNISIA: 'TN', TUNIS: 'TN', 'SAUDI ARABIA': 'SA', SAUDI: 'SA', BAHRAIN: 'BH', QATAR: 'QA' } as Record<string, string>)[countryCode] || countryCode
  const languageLocale = profile?.primary_language || 'en'
  const locale = `${languageLocale}-${region}`

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/reply-bot">
      <div className="sticky top-0 z-20 -mx-4 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <DashboardPageHeader
          icon="reply"
          iconClassName="size-5 text-blue-600 dark:text-blue-400"
          iconBgClassName="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-500/5"
          titleKey="form.page.replyBot.title"
          descriptionKey="form.page.replyBot.desc"
        />
      </div>
      <ReplyBotForm initialProductId={product} accountKey={user?.id || 'local-workspace'} currency={profile?.currency || suggestCurrencyForCountry(profile?.country || '') || ''} locale={locale} retentionDays={profile?.customer_message_retention_days || 30} />
    </DashboardShell>
  )
}
