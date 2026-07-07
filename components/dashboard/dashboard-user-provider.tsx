'use client'

import * as React from 'react'

const DashboardUserContext = React.createContext<string | null>(null)

export function DashboardUserProvider({
  userEmail,
  children,
}: {
  userEmail: string | null
  children: React.ReactNode
}) {
  return (
    <DashboardUserContext.Provider value={userEmail}>{children}</DashboardUserContext.Provider>
  )
}

export function useDashboardUserEmail() {
  return React.useContext(DashboardUserContext)
}
