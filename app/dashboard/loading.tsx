import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { DashboardHomeLoading } from '@/components/dashboard/dashboard-home-loading'

export default function DashboardLoading() {
  return (
    <DashboardShell activePath="/dashboard">
      <DashboardHomeLoading />
    </DashboardShell>
  )
}
