'use client'

import { CalendarDays, FileText, Inbox, Megaphone, MessageSquareText, Package } from 'lucide-react'
import { useApp } from '@/components/providers'
import type { TranslationKey } from '@/lib/i18n'

export function DashboardPageHeader({
  icon,
  iconClassName,
  iconBgClassName,
  titleKey,
  descriptionKey,
  badges,
}: {
  icon: 'calendar' | 'inbox' | 'reply' | 'products' | 'posts' | 'campaigns'
  iconClassName?: string
  iconBgClassName?: string
  titleKey: TranslationKey
  descriptionKey: TranslationKey
  badges?: { labelKey: TranslationKey; variant?: 'default' | 'secondary' }[]
}) {
  const { t } = useApp()
  const Icon = {
    calendar: CalendarDays,
    inbox: Inbox,
    reply: MessageSquareText,
    products: Package,
    posts: FileText,
    campaigns: Megaphone,
  }[icon]

  return (
    <section className="grid gap-2">
      {badges && badges.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {badges.map((badge) => (
            <span
              key={String(badge.labelKey)}
              className={
                badge.variant === 'secondary'
                  ? 'inline-flex items-center rounded-md border border-transparent bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground'
                  : 'inline-flex items-center rounded-md border border-transparent bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground'
              }
            >
              {t(badge.labelKey)}
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3">
        <div
          className={
            iconBgClassName ??
            'flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5'
          }
        >
          <Icon className={iconClassName ?? 'size-5 text-primary'} />
        </div>
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
            {t(titleKey)}
          </h1>
          <p className="text-muted-foreground">{t(descriptionKey)}</p>
        </div>
      </div>
    </section>
  )
}
