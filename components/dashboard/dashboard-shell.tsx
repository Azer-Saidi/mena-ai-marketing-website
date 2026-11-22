'use client'

import * as React from 'react'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bot, CalendarDays, FileText, Inbox, LayoutDashboard, Loader2, LogOut, Megaphone, Menu, MessageSquareText, Moon, Package, Palette, PanelLeftClose, PanelLeftOpen, Settings, Sparkles, Sun, X } from 'lucide-react'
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
  { href: '/dashboard/campaigns', labelKey: 'dash.nav.campaigns', icon: Megaphone },
  { href: '/dashboard/posts', labelKey: 'dash.nav.latestPosts', icon: FileText },
  { href: '/dashboard/products', labelKey: 'dash.nav.products', icon: Package },
  { href: '/dashboard/reply-bot', labelKey: 'dash.nav.replyBot', icon: MessageSquareText },
  { href: '/dashboard/calendar', labelKey: 'dash.nav.calendar', icon: CalendarDays },
  { href: '/dashboard/visuals', labelKey: 'dash.nav.visuals', icon: Palette },
  { href: '/dashboard/inbox', labelKey: 'dash.nav.inbox', icon: Inbox },
  { href: '/dashboard/profile', labelKey: 'dash.nav.profile', icon: Settings },
]

function SignOutButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-label={pending ? pendingLabel : label} title={pending ? pendingLabel : label} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60">
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LogOut className="size-4" aria-hidden="true" />}
    </button>
  )
}

export function DashboardShell({ children, userEmail, activePath }: { children: React.ReactNode; userEmail?: string | null; activePath?: string }) {
  const [sidebarOpen, setSidebarOpen] = React.useState(true)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [drawerPath, setDrawerPath] = React.useState<string | null>(null)
  const moreButtonRef = React.useRef<HTMLButtonElement>(null)
  const drawerRef = React.useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const { theme, toggleTheme, t, lang } = useApp()
  const contextEmail = useDashboardUserEmail()
  const resolvedEmail = userEmail ?? contextEmail
  const activeItem = navItems.find((item) => item.exact ? pathname === item.href : activePath === item.href || pathname === item.href)
  const currentDate = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date())
  const showDrawer = mobileOpen && drawerPath === pathname

  React.useEffect(() => {
    if (!showDrawer) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const moreButton = moreButtonRef.current
    const drawer = drawerRef.current
    const focusable = drawer?.querySelector<HTMLElement>('button:not([disabled]), a[href], select, input')
    focusable?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false)
        return
      }
      if (event.key !== 'Tab' || !drawer) return
      const items = Array.from(drawer.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], select, input'))
        .filter((item) => item.offsetParent !== null)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (previousFocus?.isConnected) previousFocus.focus()
      else moreButton?.focus()
    }
  }, [showDrawer])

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
        {mobile && <div className="mb-3 flex items-center justify-between gap-2 px-1"><LanguageSwitcher variant="ghost" /><button onClick={toggleTheme} aria-label={t('common.toggleDark')} className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}</button></div>}
        <div className={cn('flex items-center gap-3 rounded-lg bg-muted/60 p-2', !mobile && !sidebarOpen && 'justify-center bg-transparent')}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{resolvedEmail?.charAt(0).toUpperCase() ?? 'U'}</div>
          {(mobile || sidebarOpen) && <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{resolvedEmail ?? t('common.guest')}</p><p className="text-xs text-muted-foreground">{t('common.freePlan')}</p></div>}
          {(mobile || sidebarOpen) && resolvedEmail && <form action={signOut}><SignOutButton label={t('common.signOut')} pendingLabel={t('common.signingOut')} /></form>}
        </div>
      </div>
    </aside>
  )

  const mobileItems = navItems.filter((item) => ['/dashboard', '/dashboard/reply-bot', '/dashboard/inbox', '/dashboard/post-generator'].includes(item.href))

  return <div className="min-h-screen bg-background lg:flex">
    <a href="#main-content" className="fixed start-3 top-3 z-[70] -translate-y-20 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg focus:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{t('dash.shell.skipLink')}</a>
    <div className={cn('fixed inset-y-0 start-0 z-30 hidden transition-[width] duration-200 lg:block', sidebarOpen ? 'w-64' : 'w-[4.5rem]')}>{sidebar()}</div>
    {showDrawer && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label={t('common.closeMenu')} className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} /><div ref={drawerRef} role="dialog" aria-modal="true" aria-label={t('dash.shell.mobileMore')} className="absolute inset-y-0 start-0">{sidebar(true)}</div></div>}
    <div className={cn('flex min-h-screen min-w-0 flex-1 flex-col transition-[margin] duration-200', sidebarOpen ? 'lg:ms-64' : 'lg:ms-[4.5rem]')}>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-3"><button onClick={() => { setDrawerPath(pathname); setMobileOpen(true) }} aria-label={t('common.openMenu')} className="rounded-lg p-2 text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden"><Menu className="size-5" /></button><p className="truncate font-heading text-base font-semibold sm:text-lg">{activeItem ? t(activeItem.labelKey) : t('dash.nav.dashboard')}</p><span className="hidden h-5 border-s border-border sm:block" /><span className="hidden text-sm text-muted-foreground sm:block">{currentDate}</span></div>
        <div className="flex items-center gap-1 sm:gap-2"><LanguageSwitcher variant="ghost" /><button onClick={toggleTheme} aria-label={t('common.toggleDark')} className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}</button><button onClick={() => toast.info(t('dash.shell.noNotifications'))} aria-label={t('dash.shell.notifications')} className="relative flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"><Sparkles className="size-4" /><span className="sr-only">{t('dash.shell.notifications')}</span></button></div>
      </header>
      <main id="main-content" tabIndex={-1} className="w-full flex-1 px-4 py-6 pb-24 outline-none sm:px-6 sm:py-8 sm:pb-24 lg:pb-8"><div className="mx-auto grid max-w-6xl gap-6 sm:gap-8">{children}</div></main>
    </div>
    <nav aria-label={t('common.mainMenu')} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      {mobileItems.map((item) => {
        const selected = item.exact ? pathname === item.href : pathname === item.href || activePath === item.href
        return <Link key={item.href} href={item.href} aria-current={selected ? 'page' : undefined} className={cn('flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring', selected ? 'text-primary' : 'text-muted-foreground')}><item.icon className="size-5" /><span className="max-w-full truncate">{t(item.labelKey)}</span></Link>
      })}
      <button ref={moreButtonRef} type="button" onClick={() => { setDrawerPath(pathname); setMobileOpen(true) }} aria-haspopup="dialog" aria-expanded={showDrawer} className="flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"><Menu className="size-5" /><span>{t('dash.shell.mobileMore')}</span></button>
    </nav>
  </div>
}
