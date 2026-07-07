import { DashboardUserProvider } from '@/components/dashboard/dashboard-user-provider'
import { getDashboardUser } from '@/lib/dashboard/auth'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getDashboardUser()

  return (
    <DashboardUserProvider userEmail={user?.email ?? null}>
      {children}
    </DashboardUserProvider>
  )
}
