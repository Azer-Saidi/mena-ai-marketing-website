'use client'

import Link from 'next/link'
import { Send, Share2, AtSign } from 'lucide-react'
import { Logo } from '@/components/logo'
import { LanguageSwitcher } from '@/components/language-switcher'
import { useApp } from '@/components/providers'

export function SiteFooter() {
  const { t } = useApp()

  const columns = [
    {
      title: t('footer.product'),
      links: ['Features', 'Pricing', 'Browser Extension', 'Visual Studio', 'Changelog'],
    },
    {
      title: t('footer.company'),
      links: ['About', 'Careers', 'Blog', 'Contact', 'Press'],
    },
    {
      title: t('footer.resources'),
      links: ['Documentation', 'Help Center', 'Community', 'Dialect Guide', 'Status'],
    },
  ]

  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-pretty text-sm leading-relaxed text-muted-foreground">
              {t('footer.tagline')}
            </p>
            <div className="mt-6 flex items-center gap-3">
              {[Send, Share2, AtSign].map((Icon, i) => (
                <Link
                  key={i}
                  href="#"
                  className="flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  aria-label="Social link"
                >
                  <Icon className="size-4" />
                </Link>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-foreground">{col.title}</h3>
              <ul className="mt-4 flex flex-col gap-3">
                {col.links.map((link) => (
                  <li key={link}>
                    <Link
                      href="#"
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link}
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
