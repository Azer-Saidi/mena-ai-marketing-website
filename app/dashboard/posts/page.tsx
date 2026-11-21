import { redirect } from 'next/navigation'
import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { LatestPostsView } from '@/components/dashboard/latest-posts-view'
import { getDashboardUser } from '@/lib/dashboard/auth'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export default async function SavedPostsPage() {
  const user = await getDashboardUser()

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/posts')
  }

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/posts">
      <DashboardPageHeader
        icon="posts"
        titleKey="form.latestPosts.title"
        descriptionKey="form.latestPosts.description"
      />
      <LatestPostsView />
    </DashboardShell>
  )
}
