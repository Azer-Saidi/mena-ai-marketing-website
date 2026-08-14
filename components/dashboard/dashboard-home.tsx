'use client'

import {
  ArrowRight,
  CalendarClock,
  FileText,
  Inbox,
  MessageSquareText,
  Settings,
  Sparkles,
  Zap,
} from 'lucide-react'
import { dismissOnboardingChecklist } from '@/app/dashboard/actions'
import { OnboardingProgressCard, type OnboardingStep } from '@/components/dashboard/onboarding-progress-card'
import { useApp } from '@/components/providers'
import { formatDate } from '@/lib/format'
import { isSupabaseConfigured } from '@/lib/supabase/config'

const FREE_POST_LIMIT = 10

type DashboardMetrics = {
  postsGenerated: number
  repliesGenerated: number
  conversations: number
  plan: 'free' | 'pro' | 'agency'
} | null

type OnboardingState = {
  connectWhatsApp: boolean
  businessProfileComplete: boolean
  firstPostGenerated: boolean
  dismissed: boolean
}

type UpcomingPost = {
  id: string
  title: string
  scheduledFor: string
}

export function DashboardHomeContent({
  userEmail,
  metrics,
  onboarding,
  upcoming,
}: {
  userEmail?: string | null
  metrics: DashboardMetrics
  onboarding: OnboardingState
  upcoming: UpcomingPost[]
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
  ]

  const onboardingSteps: OnboardingStep[] = [
    {
      id: 'connect_whatsapp',
      label: t('dash.onboarding.connectWhatsApp.label'),
      description: t('dash.onboarding.connectWhatsApp.desc'),
      href: '/dashboard/reply-bot',
      completed: onboarding.connectWhatsApp,
    },
    {
      id: 'business_profile',
      label: t('dash.onboarding.profile.label'),
      description: t('dash.onboarding.profile.desc'),
      href: '/dashboard/profile',
      completed: onboarding.businessProfileComplete,
    },
    {
      id: 'first_post',
      label: t('dash.onboarding.firstPost.label'),
      description: t('dash.onboarding.firstPost.desc'),
      href: '/dashboard/post-generator',
      completed: onboarding.firstPostGenerated,
    },
  ]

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
      <section className="relative overflow-hidden rounded-2xl bg-linear-to-br from-primary/10 via-primary/5 to-transparent border border-primary/10 p-6 sm:p-8">
        <div className="absolute -end-20 -top-20 size-64 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-10 -start-10 size-40 rounded-full bg-accent/10 blur-2xl" />
        <div className="relative">
          <p className="text-sm font-medium text-primary">{greeting}</p>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {userEmail
              ? t('dash.home.welcomeBack', { name: userEmail.split('@')[0] })
              : t('dash.home.workspaceTitle')}
          </h1>
          <p className="mt-2 max-w-xl text-muted-foreground">{t('dash.home.subtitle')}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="/dashboard/post-generator"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-md shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0"
            >
              <Sparkles className="size-4" />
              {t('dash.home.newPost')}
            </a>
            <a
              href="/dashboard/profile"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground shadow-sm transition-all hover:bg-muted hover:shadow-md hover:-translate-y-0.5 active:translate-y-0"
            >
              <Settings className="size-4" />
              {t('dash.home.setupProfile')}
            </a>
          </div>
        </div>
      </section>

      {!onboarding.dismissed && (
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

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:border-border hover:-translate-y-0.5"
          >
            <div
              className={`absolute inset-0 bg-linear-to-br ${stat.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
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
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('dash.home.noScheduled')}</p>
        ) : (
          <div className="grid gap-2">
            {upcoming.map((item) => (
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
