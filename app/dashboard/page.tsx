import {
  ArrowRight,
  FileText,
  Inbox,
  MessageSquareText,
  Settings,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

const FREE_POST_LIMIT = 10

const quickActions = [
  {
    title: 'Generate a post',
    description: 'Create localized social content for Instagram, Facebook, or WhatsApp.',
    icon: Sparkles,
    href: '/dashboard/post-generator',
    badge: 'Ready',
    badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20',
    iconBg: 'bg-gradient-to-br from-primary/20 to-primary/5',
    iconColor: 'text-primary',
  },
  {
    title: 'Business profile',
    description: 'Set your brand context so AI drafts sound closer to your business.',
    icon: Settings,
    href: '/dashboard/profile',
    badge: 'Setup',
    badgeColor: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-amber-500/20',
    iconBg: 'bg-gradient-to-br from-amber-500/20 to-amber-500/5',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  {
    title: 'AI Reply Bot',
    description: 'Draft customer responses from pasted messages in Arabic or English.',
    icon: MessageSquareText,
    href: '/dashboard/reply-bot',
    badge: 'Ready',
    badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20',
    iconBg: 'bg-gradient-to-br from-blue-500/20 to-blue-500/5',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    title: 'Client Inbox',
    description: 'Manage and search saved customer conversations with full CRM logs.',
    icon: Inbox,
    href: '/dashboard/inbox',
    badge: 'Ready',
    badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20',
    iconBg: 'bg-gradient-to-br from-violet-500/20 to-violet-500/5',
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
]

export default async function DashboardPage() {
  const supabase = isSupabaseConfigured ? await createClient() : null
  const user = supabase ? (await supabase.auth.getUser()).data.user : null
  const metrics = supabase && user ? await getDashboardMetrics(supabase, user.id) : null

  const greeting = getGreeting()
  const stats = [
    {
      label: 'Posts Generated',
      value: String(metrics?.postsGenerated ?? 0),
      change: 'this month',
      icon: FileText,
      gradient: 'from-primary/20 to-primary/5',
      iconColor: 'text-primary',
    },
    {
      label: 'AI Replies',
      value: String(metrics?.repliesGenerated ?? 0),
      change: 'this month',
      icon: MessageSquareText,
      gradient: 'from-blue-500/20 to-blue-500/5',
      iconColor: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Conversations',
      value: String(metrics?.conversations ?? 0),
      change: 'total saved',
      icon: Inbox,
      gradient: 'from-violet-500/20 to-violet-500/5',
      iconColor: 'text-violet-600 dark:text-violet-400',
    },
    {
      label: metrics?.plan === 'pro' || metrics?.plan === 'agency' ? 'Plan' : 'Free Plan',
      value:
        metrics?.plan === 'pro' || metrics?.plan === 'agency'
          ? metrics.plan.toUpperCase()
          : String(Math.max(FREE_POST_LIMIT - (metrics?.postsGenerated ?? 0), 0)),
      change:
        metrics?.plan === 'pro' || metrics?.plan === 'agency'
          ? 'active subscription'
          : 'posts remaining',
      icon: Zap,
      gradient: 'from-amber-500/20 to-amber-500/5',
      iconColor: 'text-amber-600 dark:text-amber-400',
    },
  ]

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard">
      {/* Welcome section */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/10 p-6 sm:p-8">
        <div className="absolute -right-20 -top-20 size-64 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 size-40 rounded-full bg-accent/10 blur-2xl" />
        <div className="relative">
          <p className="text-sm font-medium text-primary">{greeting}</p>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {user?.email
              ? `Welcome back, ${user.email.split('@')[0]}`
              : 'Your AI marketing workspace'}
          </h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Generate posts, draft replies, and manage your customers — all powered by
            dialect-aware AI built for MENA businesses.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="/dashboard/post-generator"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-md shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0"
            >
              <Sparkles className="size-4" />
              New post
            </a>
            <a
              href="/dashboard/profile"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground shadow-sm transition-all hover:bg-muted hover:shadow-md hover:-translate-y-0.5 active:translate-y-0"
            >
              <Settings className="size-4" />
              Setup profile
            </a>
          </div>
        </div>
      </section>

      {!isSupabaseConfigured && (
        <section className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          <Zap className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium text-amber-800 dark:text-amber-400">Supabase not configured</p>
            <p className="mt-0.5 text-amber-700/80 dark:text-amber-400/70">
              Add <code className="rounded bg-amber-500/10 px-1 font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
              <code className="rounded bg-amber-500/10 px-1 font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to enable auth.
            </p>
          </div>
        </section>
      )}

      {/* Stats grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:border-border hover:-translate-y-0.5"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                <div className={`flex size-9 items-center justify-center rounded-xl bg-gradient-to-br ${stat.gradient} ${stat.iconColor}`}>
                  <stat.icon className="size-4" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-foreground">{stat.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.change}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Quick actions */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-foreground">Quick Actions</h2>
          <span className="text-xs text-muted-foreground">4 features</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => (
            <a
              key={action.title}
              href={action.href}
              className="group relative flex items-start gap-4 rounded-2xl border border-border/50 bg-card p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:border-border hover:-translate-y-0.5"
            >
              <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${action.iconBg} ${action.iconColor} transition-transform duration-300 group-hover:scale-110`}
              >
                <action.icon className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-foreground">{action.title}</h3>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${action.badgeColor}`}>
                    {action.badge}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{action.description}</p>
              </div>
              <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground/40 transition-all duration-200 group-hover:text-foreground group-hover:translate-x-1" />
            </a>
          ))}
        </div>
      </section>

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
        : 'free',
  }
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return '☀️ Good morning'
  if (hour < 17) return '🌤️ Good afternoon'
  return '🌙 Good evening'
}
