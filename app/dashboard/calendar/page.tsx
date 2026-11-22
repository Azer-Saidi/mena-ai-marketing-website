import { CalendarView } from '@/components/dashboard/calendar-view'
import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { getDashboardUser } from '@/lib/dashboard/auth'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function CalendarPage() {
  const user = await getDashboardUser()

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/calendar')
  }

  let country = ''
  let firstDayOfWeek: 0 | 1 = 1
  if (user && isSupabaseConfigured) {
    const supabase = await createClient()
    const { data } = await supabase.from('business_profiles').select('country, first_day_of_week').eq('user_id', user.id).maybeSingle()
    country = data?.country ?? ''
    firstDayOfWeek = data?.first_day_of_week === 0 ? 0 : 1
  }

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/calendar">
      <DashboardPageHeader
        icon="calendar"
        titleKey="form.page.calendar.title"
        descriptionKey="form.page.calendar.desc"
      />
      <CalendarView accountKey={user?.id ?? 'demo'} country={country} firstDayOfWeek={firstDayOfWeek} />
    </DashboardShell>
  )
}
