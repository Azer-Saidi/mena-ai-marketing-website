'use client'

import Link from 'next/link'
import { Logo } from '@/components/logo'
import { LanguageSwitcher } from '@/components/language-switcher'
import { useApp } from '@/components/providers'

export function SiteFooter() {
  const { t } = useApp()

  const columns = [
    {
      title: t('footer.product'),
      links: [
        { href: '/#features', key: 'footer.link.features', label: t('footer.link.features') },
        { href: '/#how', key: 'nav.howItWorks', label: t('nav.howItWorks') },
        { href: '/#pricing', key: 'footer.link.pricing', label: t('footer.link.pricing') },
        { href: '/dashboard/visuals', key: 'footer.link.visualStudio', label: t('footer.link.visualStudio') },
      ],
    },
    {
      title: t('footer.account'),
      links: [
        { href: '/login', key: 'nav.signin', label: t('nav.signin') },
        { href: '/register', key: 'nav.start', label: t('nav.start') },
      ],
    },
  ]

  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-pretty text-sm leading-relaxed text-muted-foreground">
              {t('footer.tagline')}
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-foreground">{col.title}</h3>
              <ul className="mt-4 flex flex-col gap-3">
                {col.links.map((link) => (
                  <li key={link.key}>
                    <Link
                      href={link.href}
                      className="rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} MENA AI. {t('footer.rights')}
          </p>
          <LanguageSwitcher variant="outline" />
        </div>
      </div>
    </footer>
  )
}
