import { DashboardHomeContent } from '@/components/dashboard/dashboard-home'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { isBusinessProfileComplete } from '@/lib/business-profile/completion'
import { BUSINESS_PROFILE_SELECT, type BusinessProfile } from '@/lib/business-profile/types'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const supabase = isSupabaseConfigured ? await createClient() : null
  const user = supabase ? (await supabase.auth.getUser()).data.user : null
  const [metrics, onboarding, upcoming] =
    supabase && user
      ? await Promise.all([
          getDashboardMetrics(supabase, user.id),
          getOnboardingState(supabase, user.id),
          getUpcomingScheduledPosts(supabase, user.id),
        ])
      : [null, getDemoOnboardingState(), getDemoUpcomingScheduledPosts()]

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard">
      <DashboardHomeContent
        userEmail={user?.email}
        metrics={metrics}
        onboarding={onboarding}
        upcoming={upcoming}
      />
    </DashboardShell>
  )
}

async function getDashboardMetrics(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  const startOfMonth = new Date()
  startOfMonth.setUTCDate(1)
  startOfMonth.setUTCHours(0, 0, 0, 0)

  const [posts, replies, conversations, profile] = await Promise.all([
    supabase
      .from('usage_logs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('feature', 'generate_post')
      .gte('created_at', startOfMonth.toISOString()),
    supabase
      .from('usage_logs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('feature', 'generate_reply')
      .gte('created_at', startOfMonth.toISOString()),
    supabase
      .from('conversations')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId),
    supabase.from('profiles').select('plan').eq('id', userId).maybeSingle(),
  ])

  return {
    postsGenerated: posts.count ?? 0,
    repliesGenerated: replies.count ?? 0,
    conversations: conversations.count ?? 0,
    plan:
      profile.data?.plan === 'pro' || profile.data?.plan === 'agency'
        ? profile.data.plan
        : ('free' as const),
  }
}

type OnboardingState = {
  connectWhatsApp: boolean
  businessProfileComplete: boolean
  firstPostGenerated: boolean
  dismissed: boolean
}

async function getOnboardingState(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<OnboardingState> {
  const [firstPost, businessProfile, profile] = await Promise.all([
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId),
    supabase
      .from('business_profiles')
      .select(BUSINESS_PROFILE_SELECT)
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('onboarding_dismissed, extension_connected_at')
      .eq('id', userId)
      .maybeSingle(),
  ])

  return {
    connectWhatsApp: Boolean(profile.data?.extension_connected_at),
    businessProfileComplete: isBusinessProfileComplete(
      businessProfile.data as BusinessProfile | null,
    ),
    firstPostGenerated: (firstPost.count ?? 0) > 0,
    dismissed: profile.data?.onboarding_dismissed ?? false,
  }
}

function getDemoOnboardingState(): OnboardingState {
  return {
    connectWhatsApp: true,
    businessProfileComplete: false,
    firstPostGenerated: false,
    dismissed: false,
  }
}

type UpcomingPost = {
  id: string
  title: string
  scheduledFor: string
}

async function getUpcomingScheduledPosts(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<UpcomingPost[]> {
  const start = new Date()
  const end = new Date()
  end.setDate(end.getDate() + 7)

  const { data } = await supabase
    .from('posts')
    .select('id, topic, scheduled_for')
    .eq('user_id', userId)
    .eq('status', 'scheduled')
    .not('scheduled_for', 'is', null)
    .gte('scheduled_for', start.toISOString())
    .lte('scheduled_for', end.toISOString())
    .order('scheduled_for', { ascending: true })
    .limit(5)

  return (
    data?.map((row) => ({
      id: row.id,
      title: row.topic || 'Untitled post',
      scheduledFor: row.scheduled_for as string,
    })) ?? []
  )
}

function getDemoUpcomingScheduledPosts(): UpcomingPost[] {
  const day1 = new Date(Date.now() + 2 * 86400000).toISOString()
  const day2 = new Date(Date.now() + 4 * 86400000).toISOString()
  return [
    { id: 'demo-upcoming-1', title: 'Summer offer announcement', scheduledFor: day1 },
    { id: 'demo-upcoming-2', title: 'Customer testimonial spotlight', scheduledFor: day2 },
  ]
}
