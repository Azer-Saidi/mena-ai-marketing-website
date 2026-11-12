'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bot, CalendarDays, FileText, Inbox, LayoutDashboard, LogOut, Menu, MessageSquareText, Moon, Palette, PanelLeftClose, PanelLeftOpen, Settings, Sparkles, Sun, X } from 'lucide-react'
import { signOut } from '@/app/auth/actions'
import { useDashboardUserEmail } from '@/components/dashboard/dashboard-user-provider'
import { LanguageSwitcher } from '@/components/language-switcher'
import { useApp } from '@/components/providers'
import type { TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const navItems: { href: string; labelKey: TranslationKey; icon: React.ComponentType<{ className?: string }>; exact?: boolean }[] = [
  { href: '/dashboard', labelKey: 'dash.nav.overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/post-generator', labelKey: 'dash.nav.postGenerator', icon: FileText },
  { href: '/dashboard/reply-bot', labelKey: 'dash.nav.replyBot', icon: MessageSquareText },
  { href: '/dashboard/calendar', labelKey: 'dash.nav.calendar', icon: CalendarDays },
  { href: '/dashboard/visuals', labelKey: 'dash.nav.visuals', icon: Palette },
  { href: '/dashboard/inbox', labelKey: 'dash.nav.inbox', icon: Inbox },
  { href: '/dashboard/profile', labelKey: 'dash.nav.profile', icon: Settings },
]

export function DashboardShell({ children, userEmail, activePath }: { children: React.ReactNode; userEmail?: string | null; activePath?: string }) {
  const [sidebarOpen, setSidebarOpen] = React.useState(true)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const pathname = usePathname()
  const { theme, toggleTheme, t, lang } = useApp()
  const contextEmail = useDashboardUserEmail()
  const resolvedEmail = userEmail ?? contextEmail
  const activeItem = navItems.find((item) => item.exact ? pathname === item.href : activePath === item.href || pathname === item.href)
  const currentDate = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date())

  const sidebar = (mobile = false) => (
    <aside className={cn('flex h-full flex-col border-e border-border bg-card', mobile ? 'w-[min(19rem,86vw)] shadow-2xl' : 'w-full')}>
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        <Link href="/" aria-label={t('common.homeAria')} className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Bot className="size-5" /></span>
          {(mobile || sidebarOpen) && <span className="font-heading text-base font-semibold tracking-tight">MENA AI</span>}
        </Link>
        {mobile ? <button onClick={() => setMobileOpen(false)} aria-label={t('common.closeMenu')} className="rounded-lg p-2 text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><X className="size-4" /></button> : <button onClick={() => setSidebarOpen(!sidebarOpen)} aria-label={sidebarOpen ? t('common.collapseSidebar') : t('common.expandSidebar')} className="hidden rounded-lg p-2 text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring lg:flex">{sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}</button>}
      </div>
      <nav aria-label={t('common.mainMenu')} className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {(mobile || sidebarOpen) && <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[.12em] text-muted-foreground">{t('common.mainMenu')}</p>}
        {navItems.map((item) => {
          const isActive = item.exact ? pathname === item.href : activePath === item.href || pathname === item.href
          return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} aria-current={isActive ? 'page' : undefined} title={!mobile && !sidebarOpen ? t(item.labelKey) : undefined} className={cn('group flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring', isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground', !mobile && !sidebarOpen && 'justify-center px-0')}>
            <item.icon className="size-[18px] shrink-0" />{(mobile || sidebarOpen) && <span>{t(item.labelKey)}</span>}
          </Link>
        })}
      </nav>
      <div className="border-t border-border p-3">
        <div className={cn('flex items-center gap-3 rounded-lg bg-muted/60 p-2', !mobile && !sidebarOpen && 'justify-center bg-transparent')}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{resolvedEmail?.charAt(0).toUpperCase() ?? 'U'}</div>
          {(mobile || sidebarOpen) && <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{resolvedEmail ?? t('common.guest')}</p><p className="text-xs text-muted-foreground">{t('common.freePlan')}</p></div>}
          {(mobile || sidebarOpen) && resolvedEmail && <form action={signOut}><button type="submit" aria-label={t('common.signOut')} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring"><LogOut className="size-4" /></button></form>}
        </div>
      </div>
    </aside>
  )

  return <div className="min-h-screen bg-background lg:flex">
    <div className={cn('fixed inset-y-0 start-0 z-30 hidden transition-[width] duration-200 lg:block', sidebarOpen ? 'w-64' : 'w-[4.5rem]')}>{sidebar()}</div>
    {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label={t('common.closeMenu')} className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} /><div className="absolute inset-y-0 start-0">{sidebar(true)}</div></div>}
    <div className={cn('flex min-h-screen min-w-0 flex-1 flex-col transition-[margin] duration-200', sidebarOpen ? 'lg:ms-64' : 'lg:ms-[4.5rem]')}>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-3"><button onClick={() => setMobileOpen(true)} aria-label={t('common.openMenu')} className="rounded-lg p-2 text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring lg:hidden"><Menu className="size-5" /></button><h1 className="truncate font-heading text-base font-semibold sm:text-lg">{activeItem ? t(activeItem.labelKey) : t('dash.nav.dashboard')}</h1><span className="hidden h-5 border-s border-border sm:block" /><span className="hidden text-sm text-muted-foreground sm:block">{currentDate}</span></div>
        <div className="flex items-center gap-1 sm:gap-2"><LanguageSwitcher variant="ghost" /><button onClick={toggleTheme} aria-label={t('common.toggleDark')} className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}</button><button onClick={() => toast.info(t('dash.shell.noNotifications'))} aria-label={t('dash.shell.notifications')} className="relative flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"><Sparkles className="size-4" /><span className="sr-only">{t('dash.shell.notifications')}</span></button></div>
      </header>
      <main className="w-full flex-1 px-4 py-6 sm:px-6 sm:py-8"><div className="mx-auto grid max-w-6xl gap-6 sm:gap-8">{children}</div></main>
    </div>
  </div>
}
