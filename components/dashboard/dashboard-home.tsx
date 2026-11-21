'use client'

import {
  ArrowRight,
  CheckCircle2,
  CalendarClock,
  CircleAlert,
  FileText,
  Inbox,
  ImagePlus,
  MessageSquareText,
  PackagePlus,
  Settings,
  Sparkles,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { dismissOnboardingChecklist } from '@/app/dashboard/actions'
import { OnboardingProgressCard, type OnboardingStep } from '@/components/dashboard/onboarding-progress-card'
import { useApp } from '@/components/providers'
import { formatDate, formatDateTime } from '@/lib/format'
import { isSupabaseConfigured } from '@/lib/supabase/config'

const FREE_POST_LIMIT = 10

type DashboardMetrics = {
  postsGenerated: number
  repliesGenerated: number
  conversations: number
  plan: 'free' | 'pro' | 'agency'
} | null

type OnboardingState = {
  businessProfileComplete: boolean
  firstProductAdded: boolean
  firstReplySaved: boolean
  firstPostGenerated: boolean
  dismissed: boolean
  businessName: string | null
  ownerName: string | null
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

type RecentConversation = {
  id: string
  customerName: string
  preview: string
  channel: string
  hasReply: boolean
  createdAt: string
}

export function DashboardHomeContent({
  userEmail,
  metrics,
  onboarding,
  upcoming,
  recentConversations,
  catalogNeedsReview,
}: {
  userEmail?: string | null
  metrics: DashboardMetrics
  onboarding: OnboardingState | null
  upcoming: UpcomingPosts | null
  recentConversations: { items: RecentConversation[]; unansweredCount: number } | null
  catalogNeedsReview: number | null
}) {
  const { t, lang } = useApp()

  const greeting = (() => {
    const hour = new Date().getHours()
    if (hour < 12) return t('dash.home.greeting.morning')
    if (hour < 17) return t('dash.home.greeting.afternoon')
    return t('dash.home.greeting.evening')
  })()

  const quickActions = [
    {
      title: t('dash.home.action.generatePost.title'),
      description: t('dash.home.action.generatePost.desc'),
      icon: Sparkles,
      href: '/dashboard/post-generator',
      badge: t('dash.home.badge.ready'),
      badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20',
      iconBg: 'bg-gradient-to-br from-primary/20 to-primary/5',
      iconColor: 'text-primary',
    },
    {
      title: t('dash.home.action.profile.title'),
      description: t('dash.home.action.profile.desc'),
      icon: Settings,
      href: '/dashboard/profile',
      badge: t('dash.home.badge.setup'),
      badgeColor: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-amber-500/20',
      iconBg: 'bg-gradient-to-br from-amber-500/20 to-amber-500/5',
      iconColor: 'text-amber-600 dark:text-amber-400',
    },
    {
      title: t('dash.home.action.replyBot.title'),
      description: t('dash.home.action.replyBot.desc'),
      icon: MessageSquareText,
      href: '/dashboard/reply-bot',
      badge: t('dash.home.badge.ready'),
      badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20',
      iconBg: 'bg-gradient-to-br from-blue-500/20 to-blue-500/5',
      iconColor: 'text-blue-600 dark:text-blue-400',
    },
    {
      title: t('dash.home.action.inbox.title'),
      description: t('dash.home.action.inbox.desc'),
      icon: Inbox,
      href: '/dashboard/inbox',
      badge: t('dash.home.badge.ready'),
      badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20',
      iconBg: 'bg-gradient-to-br from-violet-500/20 to-violet-500/5',
      iconColor: 'text-violet-600 dark:text-violet-400',
    },
    {
      title: t('dash.home.action.addProduct.title'),
      description: t('dash.home.action.addProduct.desc'),
      icon: PackagePlus,
      href: '/dashboard/products',
      badge: t('dash.home.badge.setup'),
      badgeColor: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-amber-500/20',
      iconBg: 'bg-amber-500/10',
      iconColor: 'text-amber-700 dark:text-amber-400',
    },
    {
      title: t('dash.home.action.visual.title'),
      description: t('dash.home.action.visual.desc'),
      icon: ImagePlus,
      href: '/dashboard/visuals',
      badge: t('dash.home.badge.ready'),
      badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20',
      iconBg: 'bg-violet-500/10',
      iconColor: 'text-violet-700 dark:text-violet-400',
    },
  ]

  const onboardingSteps: OnboardingStep[] = onboarding ? [
    {
      id: 'business_profile',
      label: t('dash.onboarding.profile.label'),
      description: t('dash.onboarding.profile.desc'),
      href: '/dashboard/profile',
      completed: onboarding.businessProfileComplete,
    },
    {
      id: 'first_product',
      label: t('dash.onboarding.product.label'),
      description: t('dash.onboarding.product.desc'),
      href: '/dashboard/products',
      completed: onboarding.firstProductAdded,
    },
    {
      id: 'first_reply',
      label: t('dash.onboarding.reply.label'),
      description: t('dash.onboarding.reply.desc'),
      href: '/dashboard/reply-bot',
      completed: onboarding.firstReplySaved,
    },
    {
      id: 'first_post',
      label: t('dash.onboarding.firstPost.label'),
      description: t('dash.onboarding.firstPost.desc'),
      href: '/dashboard/post-generator',
      completed: onboarding.firstPostGenerated,
    },
  ] : []

  const nextOnboardingStep = onboardingSteps.find((step) => !step.completed)
  const nextAction = nextOnboardingStep
    ? { title: nextOnboardingStep.label, href: nextOnboardingStep.href }
    : !onboarding
      ? { title: t('dash.home.next.reply'), href: '/dashboard/reply-bot' }
      : (recentConversations?.unansweredCount ?? 0) > 0
        ? { title: t('dash.home.next.inbox'), href: '/dashboard/inbox?filter=no-reply' }
        : upcoming?.count === 0
          ? { title: t('dash.home.next.post'), href: '/dashboard/post-generator' }
          : { title: t('dash.home.next.reply'), href: '/dashboard/reply-bot' }

  const stats = [
    {
      label: t('dash.home.stat.posts'),
      value: String(metrics?.postsGenerated ?? 0),
      change: t('dash.home.stat.thisMonth'),
      emptyHint: t('dash.home.stat.empty.posts'),
      icon: FileText,
      gradient: 'from-primary/20 to-primary/5',
      iconColor: 'text-primary',
    },
    {
      label: t('dash.home.stat.replies'),
      value: String(metrics?.repliesGenerated ?? 0),
      change: t('dash.home.stat.thisMonth'),
      emptyHint: t('dash.home.stat.empty.replies'),
      icon: MessageSquareText,
      gradient: 'from-blue-500/20 to-blue-500/5',
      iconColor: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: t('dash.home.stat.conversations'),
      value: String(metrics?.conversations ?? 0),
      change: t('dash.home.stat.totalSaved'),
      emptyHint: t('dash.home.stat.empty.conversations'),
      icon: Inbox,
      gradient: 'from-violet-500/20 to-violet-500/5',
      iconColor: 'text-violet-600 dark:text-violet-400',
    },
    {
      label:
        metrics?.plan === 'pro' || metrics?.plan === 'agency'
          ? t('dash.home.stat.plan')
          : t('common.freePlan'),
      value:
        metrics?.plan === 'pro' || metrics?.plan === 'agency'
          ? metrics.plan.toUpperCase()
          : String(Math.max(FREE_POST_LIMIT - (metrics?.postsGenerated ?? 0), 0)),
      change:
        metrics?.plan === 'pro' || metrics?.plan === 'agency'
          ? t('dash.home.stat.activeSubscription')
          : t('dash.home.stat.postsRemaining'),
      icon: Zap,
      gradient: 'from-amber-500/20 to-amber-500/5',
      iconColor: 'text-amber-600 dark:text-amber-400',
    },
  ]

  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div>
          <p className="text-sm font-medium text-primary">{greeting}</p>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t('dash.home.welcomeBack', { name: onboarding?.ownerName || userEmail?.split('@')[0] || t('common.guest') })}
          </h1>
          {onboarding?.businessName && <p className="mt-1 text-sm font-medium text-foreground"><bdi dir="auto">{onboarding.businessName}</bdi></p>}
          <p className="mt-1 text-sm text-muted-foreground">{new Intl.DateTimeFormat(lang, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date())}</p>
          <p className="mt-2 max-w-xl text-muted-foreground">{t('dash.home.subtitle')}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={nextAction.href}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-transparent bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Sparkles className="size-4" />
              {nextAction.title}
            </Link>
            <Link
              href="/dashboard/profile"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Settings className="size-4" />
              {t('dash.home.action.profile.title')}
            </Link>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:flex-row sm:items-center sm:justify-between" aria-labelledby="next-step-title">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{t('dash.home.nextStep')}</p><h2 id="next-step-title" className="mt-1 font-heading text-lg font-semibold">{nextAction.title}</h2></div>
        <Link href={nextAction.href} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-transparent bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><span>{t('dash.home.nextAction')}</span><ArrowRight className="size-4 rtl:rotate-180" /></Link>
      </section>

      {onboarding && !onboarding.dismissed && (
        <section>
          <OnboardingProgressCard steps={onboardingSteps} dismissAction={dismissOnboardingChecklist} />
        </section>
      )}

      {!isSupabaseConfigured && (
        <section className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          <Zap className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium text-amber-800 dark:text-amber-400">
              {t('dash.home.supabaseNotConfigured')}
            </p>
            <p className="mt-0.5 text-amber-700/80 dark:text-amber-400/70">
              {t('dash.home.supabaseHint')}
            </p>
          </div>
        </section>
      )}

      {metrics && <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div
              className={`absolute inset-0 bg-linear-to-br ${stat.gradient} opacity-0`}
            />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                <div
                  className={`flex size-9 items-center justify-center rounded-xl bg-linear-to-br ${stat.gradient} ${stat.iconColor}`}
                >
                  <stat.icon className="size-4" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-foreground">{stat.value}</p>
              {stat.value === '0' && stat.emptyHint ? (
                <p className="mt-1 text-xs text-muted-foreground">{stat.emptyHint}</p>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">{stat.change}</p>
              )}
            </div>
          </div>
        ))}
      </section>}

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-labelledby="workspace-activity-title">
        <div className="mb-5">
          <h2 id="workspace-activity-title" className="font-heading text-lg font-semibold">{t('dash.home.activity.title')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('dash.home.activity.subtitle')}</p>
        </div>
        {metrics ? <div className="grid gap-5 sm:grid-cols-3">
          {[
            { label: t('dash.home.activity.posts'), value: metrics.postsGenerated },
            { label: t('dash.home.activity.replies'), value: metrics.repliesGenerated },
            { label: t('dash.home.activity.conversations'), value: metrics.conversations },
          ].map((item) => {
            const maximum = Math.max(metrics.postsGenerated, metrics.repliesGenerated, metrics.conversations, 1)
            return <div key={item.label}>
              <div className="mb-2 flex items-baseline justify-between gap-2 text-sm"><span className="text-muted-foreground">{item.label}</span><span className="font-semibold tabular-nums">{item.value}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${item.label}: ${item.value}`}><div className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${item.value ? Math.max(item.value / maximum * 100, 3) : 0}%` }} /></div>
            </div>
          })}
        </div> : <p className="text-sm text-muted-foreground">{t('dash.home.activity.empty')}</p>}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-foreground">
            {t('dash.home.quickActions')}
          </h2>
          <span className="text-xs text-muted-foreground">{t('dash.home.featuresCount')}</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => (
            <a
              key={action.href}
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
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${action.badgeColor}`}
                  >
                    {action.badge}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{action.description}</p>
              </div>
              <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground/40 transition-all duration-200 group-hover:text-foreground group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </a>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-labelledby="attention-title">
        <div className="mb-4 flex items-center gap-2">
          <CircleAlert className="size-5 text-primary" />
          <h2 id="attention-title" className="font-heading text-lg font-semibold">{t('dash.home.attention.title')}</h2>
        </div>
        {recentConversations && catalogNeedsReview !== null && upcoming !== null ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <AttentionCount
              href="/dashboard/inbox?filter=no-reply"
              label={t('dash.home.attention.unanswered')}
              count={recentConversations.unansweredCount}
              clearLabel={t('dash.home.attention.clear')}
              locale={lang}
            />
            <AttentionCount
              href="/dashboard/products?filter=needs-review"
              label={t('dash.home.attention.catalog')}
              count={catalogNeedsReview}
              clearLabel={t('dash.home.attention.clear')}
              locale={lang}
            />
            <AttentionCount
              href="/dashboard/calendar"
              label={t('dash.home.attention.upcoming')}
              count={upcoming.count}
              clearLabel={t('dash.home.attention.clear')}
              locale={lang}
            />
          </div>
        ) : (
          <RetryPanel />
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-labelledby="recent-conversations-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Inbox className="size-5 text-primary" />
            <h2 id="recent-conversations-title" className="font-heading text-lg font-semibold">{t('dash.home.recentConversations')}</h2>
          </div>
          <a href="/dashboard/inbox" className="text-sm font-medium text-primary hover:underline">{t('dash.home.openInbox')}</a>
        </div>
        {recentConversations === null ? (
          <RetryPanel />
        ) : recentConversations.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-5 text-center">
            <p className="text-sm text-muted-foreground">{t('dash.home.noConversations')}</p>
            <a href="/dashboard/reply-bot" className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">{t('dash.home.pasteMessage')}</a>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {recentConversations.items.map((conversation) => (
              <a key={conversation.id} href="/dashboard/inbox" className="flex min-h-16 items-center justify-between gap-4 py-3 focus-visible:outline-2 focus-visible:outline-ring">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold"><bdi dir="auto">{conversation.customerName}</bdi></span>
                  <span dir="auto" className="mt-1 block truncate text-sm text-muted-foreground">{conversation.preview}</span>
                  <span className="mt-1 block text-xs text-muted-foreground"><bdi dir="auto">{conversation.channel.replaceAll('_', ' ')}</bdi></span>
                </span>
                <span className="shrink-0 text-end">
                  <span className="flex items-center justify-end gap-1 text-xs font-medium">
                    {conversation.hasReply ? <CheckCircle2 className="size-3.5 text-emerald-600" /> : <CircleAlert className="size-3.5 text-amber-600" />}
                    {conversation.hasReply ? t('dash.home.replyDrafted') : t('dash.home.awaitingReply')}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{formatDateTime(conversation.createdAt, lang)}</span>
                </span>
              </a>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock className="size-4 text-primary" />
            <h2 className="font-heading text-lg font-semibold text-foreground">
              {t('dash.home.upcomingWeek')}
            </h2>
          </div>
          <a href="/dashboard/calendar" className="text-xs font-medium text-primary hover:underline">
            {t('dash.home.openCalendar')}
          </a>
        </div>
        {upcoming === null ? <RetryPanel /> : upcoming.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-5">
            <p className="text-sm text-muted-foreground">{t('dash.home.noScheduled')}</p>
            <a href="/dashboard/post-generator" className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">{t('dash.home.newPost')}</a>
          </div>
        ) : (
          <div className="grid gap-2">
            {upcoming.items.map((item) => (
              <a
                key={item.id}
                href="/dashboard/calendar"
                className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-3 py-2 text-sm transition-all hover:-translate-y-0.5 hover:bg-muted/40"
              >
                <span className="truncate font-medium text-foreground">{item.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDate(item.scheduledFor, lang)}
                </span>
              </a>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

function RetryPanel() {
  const { t } = useApp()

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
      <span>{t('dash.home.loadError')}</span>
      <a href="/dashboard" className="font-semibold text-primary underline">{t('dash.home.tryAgain')}</a>
    </div>
  )
}

function AttentionCount({
  href,
  label,
  count,
  clearLabel,
  locale,
  note,
}: {
  href?: string
  label: string
  count: number
  clearLabel: string
  locale: string
  note?: string
}) {
  const isClear = count === 0
  const content = (
    <>
      <span className="text-sm font-medium">
        {label}
        {note && <span className="mt-1 block text-xs font-normal text-muted-foreground">{note}</span>}
      </span>
      <span className="inline-flex items-center gap-1 text-sm font-semibold">
        {isClear && <CheckCircle2 className="size-4 text-emerald-600" />}
        {isClear ? clearLabel : new Intl.NumberFormat(locale).format(count)}
      </span>
    </>
  )
  const className = 'flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border p-4'

  if (!href) return <div className={className}>{content}</div>

  return (
    <a href={href} className={`${className} hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}>
      {content}
    </a>
  )
}
