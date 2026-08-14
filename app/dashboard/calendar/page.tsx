import { CalendarDays } from 'lucide-react'
import { CalendarView } from '@/components/dashboard/calendar-view'
import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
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
      <DashboardPageHeader
        icon={CalendarDays}
        titleKey="form.page.calendar.title"
        descriptionKey="form.page.calendar.desc"
      />
      <CalendarView />
    </DashboardShell>
  )
}
