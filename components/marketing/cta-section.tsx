'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApp } from '@/components/providers'
import { Reveal } from '@/components/marketing/reveal'

export function CtaSection() {
  const { t, dir } = useApp()

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-16 text-center sm:px-16">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(50% 50% at 100% 0%, var(--accent) 0%, transparent 60%), radial-gradient(50% 50% at 0% 100%, var(--accent) 0%, transparent 60%)',
            }}
          />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-balance font-heading text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
              {t('cta.title')}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-pretty text-lg text-primary-foreground/80">
              {t('cta.subtitle')}
            </p>
            <Button
              size="lg"
              variant="secondary"
              className="mt-8 gap-2"
              render={<Link href="/register" />}
            >
              {t('cta.button')}
              <ArrowRight className={dir === 'rtl' ? 'rotate-180' : ''} data-icon="inline-end" />
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
