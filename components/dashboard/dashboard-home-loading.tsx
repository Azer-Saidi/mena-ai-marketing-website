'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { useApp } from '@/components/providers'

export function DashboardHomeLoading() {
  const { t } = useApp()

  return (
    <div role="status" aria-label={t('dash.home.loading')} aria-busy="true" className="grid gap-6 sm:gap-8">
      <Skeleton className="h-48 rounded-2xl" />
      <Skeleton className="h-24 rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-28 rounded-xl" />)}
      </div>
      <Skeleton className="h-52 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  )
}
