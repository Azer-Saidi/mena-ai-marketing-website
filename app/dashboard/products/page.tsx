import { redirect } from 'next/navigation'
import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { ProductsView } from '@/components/dashboard/products-view'
import { getDashboardUser } from '@/lib/dashboard/auth'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>
}) {
  const [user, params] = await Promise.all([getDashboardUser(), searchParams])

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/products')
  }

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/products">
      <DashboardPageHeader
        icon="products"
        titleKey="dash.nav.products"
        descriptionKey="dash.products.description"
      />
      <ProductsView initialNeedsReview={params.filter === 'needs-review'} />
    </DashboardShell>
  )
}
