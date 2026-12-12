import { DashboardHomeContent } from '@/components/dashboard/dashboard-home'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { isBusinessProfileComplete } from '@/lib/business-profile/completion'
import { BUSINESS_PROFILE_SELECT, type BusinessProfile } from '@/lib/business-profile/types'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const supabase = isSupabaseConfigured ? await createClient() : null
  const user = supabase ? (await supabase.auth.getUser()).data.user : null
  let metrics: DashboardMetrics = null
  let onboarding: OnboardingState | null = null
  let upcoming: UpcomingPosts | null = null
  let recentConversations: { items: RecentConversation[]; unansweredCount: number } | null = null
  let catalogNeedsReview: number | null = null

  if (supabase && user) {
    const data = await Promise.all([
      getDashboardMetrics(supabase, user.id),
      getOnboardingState(supabase, user.id),
      getUpcomingScheduledPosts(supabase, user.id),
      getRecentConversations(supabase, user.id),
      getCatalogNeedsReview(supabase, user.id),
    ])
    metrics = data[0]
    onboarding = data[1]
    upcoming = data[2]
    recentConversations = data[3]
    catalogNeedsReview = data[4]
  }

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard">
      <DashboardHomeContent
        userEmail={user?.email}
        metrics={metrics}
        onboarding={onboarding}
        upcoming={upcoming}
        recentConversations={recentConversations}
        catalogNeedsReview={catalogNeedsReview}
      />
    </DashboardShell>
  )
}

type DashboardMetrics = {
  postsGenerated: number
  repliesGenerated: number
  conversations: number
  plan: 'free' | 'pro' | 'agency'
} | null

async function getDashboardMetrics(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<DashboardMetrics> {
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
      .eq('user_id', userId)
      .neq('source', 'test'),
    supabase.from('profiles').select('plan').eq('id', userId).maybeSingle(),
  ])

  if (posts.error || replies.error || conversations.error || profile.error) return null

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
  businessProfileComplete: boolean
  firstProductAdded: boolean
  firstReplySaved: boolean
  firstPostGenerated: boolean
  dismissed: boolean
  businessName: string | null
  ownerName: string | null
}

async function getOnboardingState(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<OnboardingState | null> {
  const [firstPost, businessProfile, profile, products, repliedConversation] = await Promise.all([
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
      .select('onboarding_dismissed, full_name')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_active', true),
    supabase
      .from('conversations')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .neq('source', 'test')
      .not('ai_reply', 'is', null)
      .neq('ai_reply', ''),
  ])

  if (firstPost.error || businessProfile.error || profile.error || products.error || repliedConversation.error) return null

  const businessProfileComplete = isBusinessProfileComplete(
    businessProfile.data as BusinessProfile | null,
  )
  const firstProductAdded = (products.count ?? 0) > 0
  const firstReplySaved = (repliedConversation.count ?? 0) > 0
  const firstPostGenerated = (firstPost.count ?? 0) > 0

  return {
    businessProfileComplete,
    firstProductAdded,
    firstReplySaved,
    firstPostGenerated,
    businessName: businessProfile.data?.business_name ?? null,
    ownerName: profile.data?.full_name ?? null,
    dismissed: Boolean(profile.data?.onboarding_dismissed) && businessProfileComplete && firstProductAdded && firstReplySaved && firstPostGenerated,
  }
}

type UpcomingPost = {
  id: string
  title: string
  scheduledFor: string
}

type UpcomingPosts = {
  items: UpcomingPost[]
  count: number
}

async function getUpcomingScheduledPosts(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<UpcomingPosts | null> {
  const start = new Date()
  const end = new Date()
  end.setDate(end.getDate() + 7)

  const { data, count, error } = await supabase
    .from('posts')
    .select('id, topic, scheduled_for', { count: 'exact' })
    .eq('user_id', userId)
    .eq('status', 'scheduled')
    .not('scheduled_for', 'is', null)
    .gte('scheduled_for', start.toISOString())
    .lte('scheduled_for', end.toISOString())
    .order('scheduled_for', { ascending: true })
    .limit(5)

  if (error) return null

  return {
    count: count ?? 0,
    items: data?.map((row) => ({
      id: row.id,
      title: row.topic || 'Untitled post',
      scheduledFor: row.scheduled_for as string,
    })) ?? [],
  }
}

type RecentConversation = {
  id: string
  customerName: string
  preview: string
  channel: string
  hasReply: boolean
  createdAt: string
}

async function getRecentConversations(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<{ items: RecentConversation[]; unansweredCount: number } | null> {
  const [recent, unanswered] = await Promise.all([
    supabase
      .from('conversations')
      .select('id, customer_name, customer_message, ai_reply, channel, created_at')
      .eq('user_id', userId)
      .neq('source', 'test')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('conversations')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .neq('source', 'test')
      .or('ai_reply.is.null,ai_reply.eq.""'),
  ])

  if (recent.error || unanswered.error) return null

  return {
    items: (recent.data ?? []).map((row) => ({
      id: row.id,
      customerName: row.customer_name,
      preview: row.customer_message,
      channel: row.channel,
      hasReply: Boolean(row.ai_reply?.trim()),
      createdAt: row.created_at,
    })),
    unansweredCount: unanswered.count ?? 0,
  }
}

async function getCatalogNeedsReview(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<number | null> {
  const { data, error } = await supabase
    .from('products')
    .select('price, currency, stock_count, updated_at')
    .eq('user_id', userId)
    .eq('is_active', true)

  if (error) return null

  const staleBefore = Date.now() - 30 * 24 * 60 * 60 * 1000
  return (data ?? []).filter((product) => {
    const missingFact = product.price == null || !product.currency?.trim() || product.stock_count == null
    const stale = Boolean(product.updated_at) && new Date(product.updated_at).getTime() < staleBefore
    return missingFact || stale
  }).length
}
