'use client'

import { useApp } from '@/components/providers'

export function TrustBar() {
  const { t } = useApp()

  const stats = [
    { value: '3', label: t('trust.languages') },
    { value: '3', label: t('trust.dialects') },
    { value: 'RTL', label: t('trust.rtlSupport') },
    { value: t('trust.freeValue'), label: t('trust.freeStart') },
  ]

  return (
    <section className="border-y border-border bg-muted/30">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col items-center text-center">
            <span className="font-heading text-3xl font-bold text-foreground lg:text-4xl">
              {stat.value}
            </span>
            <span className="mt-1 text-sm text-muted-foreground">{stat.label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
