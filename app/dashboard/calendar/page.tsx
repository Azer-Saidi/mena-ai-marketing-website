import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { CalendarView } from '@/components/dashboard/calendar-view'
import { getDashboardUser } from '@/lib/dashboard/auth'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { redirect } from 'next/navigation'

export default async function CalendarPage() {
  const user = await getDashboardUser()

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/calendar')
  }

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/calendar">
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5">
            <svg className="size-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground">Content Calendar</h2>
            <p className="text-sm text-muted-foreground">Plan and schedule your social media posts</p>
          </div>
        </div>
      </div>
      <CalendarView />
    </DashboardShell>
  )
}
