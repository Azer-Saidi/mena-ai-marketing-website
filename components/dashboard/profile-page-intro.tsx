'use client'

import { BriefcaseBusiness, Sparkles } from 'lucide-react'
import { useApp } from '@/components/providers'

export function ProfilePageIntro({ showGate }: { showGate: boolean }) {
  const { t } = useApp()

  return (
    <>
      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-border/70 bg-card px-5 py-6 shadow-sm sm:px-8 sm:py-8">
        <div aria-hidden="true" className="pointer-events-none absolute -end-20 -top-28 -z-10 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 sm:size-14">
            <BriefcaseBusiness className="size-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
                <Sparkles className="size-3" aria-hidden="true" />
                {t('form.page.profile.badge.task')}
              </span>
              <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-medium text-muted-foreground">
                {t('form.page.profile.badge.section')}
              </span>
            </div>
            <h1 className="mt-2 text-balance font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('form.page.profile.title')}
            </h1>
            <p className="mt-2 max-w-2xl text-pretty text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              {t('form.page.profile.desc')}
            </p>
          </div>
        </div>
      </section>

      {showGate && (
        <section className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 text-sm sm:p-5">
          <span className="text-lg leading-none">⚠️</span>
          <p className="text-amber-800 dark:text-amber-300">{t('form.page.profile.gate')}</p>
        </section>
      )}
    </>
  )
}
