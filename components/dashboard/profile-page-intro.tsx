'use client'

import { Badge } from '@/components/ui/badge'
import { useApp } from '@/components/providers'

export function ProfilePageIntro({ showGate }: { showGate: boolean }) {
  const { t } = useApp()

  return (
    <>
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{t('form.page.profile.badge.task')}</Badge>
          <Badge variant="secondary">{t('form.page.profile.badge.section')}</Badge>
        </div>
        <h1 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground">
          {t('form.page.profile.title')}
        </h1>
        <p className="max-w-2xl text-pretty text-muted-foreground">{t('form.page.profile.desc')}</p>
      </section>

      {showGate && (
        <section className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          <span className="text-lg leading-none">⚠️</span>
          <p className="text-amber-800 dark:text-amber-300">{t('form.page.profile.gate')}</p>
        </section>
      )}
    </>
  )
}
