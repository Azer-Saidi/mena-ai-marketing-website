'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowRight, Play, Sparkles, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApp } from '@/components/providers'
import { WhatsAppMockup } from '@/components/marketing/whatsapp-mockup'
import { InteractiveDemoModal } from '@/components/marketing/interactive-demo-modal'

export function Hero() {
  const { t, dir } = useApp()
  const [isDemoOpen, setIsDemoOpen] = React.useState(false)

  return (
    <section className="relative overflow-hidden">
      {/* subtle background accents */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(60% 60% at 50% 0%, color-mix(in oklch, var(--primary) 14%, transparent) 0%, transparent 70%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.4] [mask-image:radial-gradient(70%_50%_at_50%_0%,black,transparent)]"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:gap-8 lg:py-28 lg:px-8">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm"
          >
            <span className="flex size-4 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Sparkles className="size-2.5" />
            </span>
            {t('hero.badge')}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05 }}
            className="mt-6 text-balance font-heading text-4xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
          >
            {t('hero.title')}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground"
          >
            {t('hero.subtitle')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18 }}
            className="mt-8 flex flex-col gap-3 sm:flex-row"
          >
            <Button size="lg" className="gap-2" render={<Link href="/register" />}>
              {t('hero.ctaPrimary')}
              <ArrowRight className={dir === 'rtl' ? 'rotate-180' : ''} data-icon="inline-end" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="gap-2"
              type="button"
              onClick={() => setIsDemoOpen(true)}
            >
              <Play data-icon="inline-start" />
              {t('hero.ctaSecondary')}
            </Button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.28 }}
            className="mt-5 flex items-center gap-2 text-sm text-muted-foreground"
          >
            <Check className="size-4 text-primary" />
            {t('hero.note')}
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <WhatsAppMockup />
        </motion.div>
      </div>

      <InteractiveDemoModal isOpen={isDemoOpen} onClose={() => setIsDemoOpen(false)} />
    </section>
  )
}
