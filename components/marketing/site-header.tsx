'use client'

import * as React from 'react'
import Link from 'next/link'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Logo } from '@/components/logo'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/theme-toggle'
import { useApp } from '@/components/providers'

export function SiteHeader() {
  const { t, lang } = useApp()
  const [open, setOpen] = React.useState(false)

  const links = [
    { href: '#features', label: t('nav.features') },
    { href: '#how', label: t('nav.howItWorks') },
    { href: '#pricing', label: t('nav.pricing') },
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="MENA AI home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <div className="hidden items-center gap-1.5 sm:flex">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex"
            render={<Link href="/login" />}
          >
            {t('nav.signin')}
          </Button>
          <Button size="sm" className="hidden sm:inline-flex" render={<Link href="/register" />}>
            {t('nav.start')}
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button variant="outline" size="icon" className="md:hidden" aria-label={t('common.openMenu')}>
                  <Menu />
                </Button>
              }
            />
            <SheetContent side={lang === 'ar' ? 'left' : 'right'} className="w-72">
              <SheetTitle className="sr-only">{t('nav.menuLabel')}</SheetTitle>
              <div className="flex flex-col gap-6 px-4 py-6">
                <Logo />
                <nav className="flex flex-col gap-1">
                  {links.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {link.label}
                    </a>
                  ))}
                </nav>
                <div className="flex items-center justify-between">
                  <LanguageSwitcher variant="outline" />
                  <ThemeToggle />
                </div>
                <div className="flex flex-col gap-2">
                  <Button variant="outline" render={<Link href="/login" />}>
                    {t('nav.signin')}
                  </Button>
                  <Button render={<Link href="/register" />}>{t('nav.start')}</Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
