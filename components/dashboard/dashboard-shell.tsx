'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  Sun,
  User,
} from 'lucide-react'
import { signOut } from '@/app/auth/actions'
import { useDashboardUserEmail } from '@/components/dashboard/dashboard-user-provider'
import { Logo } from '@/components/logo'
import { cn } from '@/lib/utils'
import { useApp } from '@/components/providers'

import { CalendarDays } from 'lucide-react'

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/post-generator', label: 'Post Generator', icon: Sparkles },
  { href: '/dashboard/reply-bot', label: 'Reply Bot', icon: MessageSquareText },
  { href: '/dashboard/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/dashboard/visuals', label: 'Visual Studio', icon: Palette },
  { href: '/dashboard/inbox', label: 'Inbox', icon: Inbox },
  { href: '/dashboard/profile', label: 'Business Profile', icon: Settings },
]

export function DashboardShell({
  children,
  userEmail,
  activePath,
}: {
  children: React.ReactNode
  userEmail?: string | null
  activePath?: string
}) {
  const [sidebarOpen, setSidebarOpen] = React.useState(true)
  const pathname = usePathname()
  const { theme, toggleTheme } = useApp()
  const contextEmail = useDashboardUserEmail()
  const resolvedEmail = userEmail ?? contextEmail

  const getInitials = (email: string | null | undefined) => {
    if (!email) return 'U'
    return email.charAt(0).toUpperCase()
  }

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 flex flex-col border-r border-border/50 bg-card/80 backdrop-blur-xl transition-all duration-300 ease-in-out',
          sidebarOpen ? 'w-64' : 'w-[72px]',
        )}
      >
        {/* Logo area */}
        <div className="flex h-16 items-center justify-between border-b border-border/50 px-4">
          <Link href="/" aria-label="MENA AI home" className="flex items-center gap-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-md shadow-primary/20">
              <Bot className="size-5" />
            </div>
            {sidebarOpen && (
              <span className="font-heading text-lg font-bold tracking-tight animate-in fade-in slide-in-from-left-2 duration-200">
                MENA AI
              </span>
            )}
          </Link>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            suppressHydrationWarning
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {sidebarOpen && (
            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">
              Main Menu
            </p>
          )}
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : activePath === item.href || pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-gradient-to-r from-primary/15 to-primary/5 text-primary shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground',
                  !sidebarOpen && 'justify-center px-0',
                )}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-primary" />
                )}
                <item.icon
                  className={cn(
                    'size-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110',
                    isActive && 'text-primary',
                  )}
                />
                {sidebarOpen && (
                  <span className="animate-in fade-in slide-in-from-left-1 duration-150">
                    {item.label}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* User section */}
        <div className="border-t border-border/50 p-3">
          <div
            className={cn(
              'flex items-center gap-3 rounded-xl bg-muted/50 p-2.5 transition-all',
              !sidebarOpen && 'justify-center bg-transparent p-0',
            )}
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-accent/20 text-sm font-semibold text-primary ring-2 ring-primary/10">
              {getInitials(resolvedEmail)}
            </div>
            {sidebarOpen && (
              <div className="min-w-0 flex-1 animate-in fade-in slide-in-from-left-2 duration-200">
                <p className="truncate text-sm font-medium text-foreground">
                  {resolvedEmail ?? 'Guest'}
                </p>
                <p className="text-xs text-muted-foreground">Free Plan</p>
              </div>
            )}
            {sidebarOpen && resolvedEmail && (
              <form action={signOut}>
                <button
                  type="submit"
                  suppressHydrationWarning
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Sign out"
                >
                  <LogOut className="size-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out',
          sidebarOpen ? 'ml-64' : 'ml-[72px]',
        )}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border/50 bg-background/80 px-6 backdrop-blur-lg">
          <div className="flex items-center gap-4">
            <h2 className="font-heading text-lg font-semibold text-foreground">
              {navItems.find((i) => (i.exact ? pathname === i.href : activePath === i.href))?.label ??
                'Dashboard'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {/* Dark mode toggle */}
            <button
              onClick={toggleTheme}
              suppressHydrationWarning
              className="flex size-9 items-center justify-center rounded-xl border border-border text-muted-foreground transition-all hover:bg-muted hover:text-foreground"
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            {!resolvedEmail && (
              <Link
                href="/login"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-md hover:shadow-primary/30"
              >
                Sign in
              </Link>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 px-6 py-8">
          <div className="mx-auto grid max-w-6xl gap-8">{children}</div>
        </main>
      </div>
    </div>
  )
}
