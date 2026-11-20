'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Check, Copy, Sparkles, X, ShieldCheck, ArrowRight, Store } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApp } from '@/components/providers'
import Link from 'next/link'

interface InteractiveDemoModalProps {
  isOpen: boolean
  onClose: () => void
}

export function InteractiveDemoModal({ isOpen, onClose }: InteractiveDemoModalProps) {
  const { t, dir, lang } = useApp()
  const [activeScenario, setActiveScenario] = React.useState<1 | 2 | 3>(1)
  const [copied, setCopied] = React.useState(false)

  const scenarios = [
    {
      id: 1 as const,
      nameKey: 'demo.scenario1.name' as const,
      inquiryKey: 'demo.scenario1.inquiry' as const,
      replyKey: 'demo.scenario1.reply' as const,
      factsKey: 'demo.scenario1.facts' as const,
      isRtl: true,
    },
    {
      id: 2 as const,
      nameKey: 'demo.scenario2.name' as const,
      inquiryKey: 'demo.scenario2.inquiry' as const,
      replyKey: 'demo.scenario2.reply' as const,
      factsKey: 'demo.scenario2.facts' as const,
      isRtl: true,
    },
    {
      id: 3 as const,
      nameKey: 'demo.scenario3.name' as const,
      inquiryKey: 'demo.scenario3.inquiry' as const,
      replyKey: 'demo.scenario3.reply' as const,
      factsKey: 'demo.scenario3.facts' as const,
      isRtl: lang === 'ar',
    },
  ]

  const current = scenarios.find((s) => s.id === activeScenario) || scenarios[0]

  const handleCopy = async () => {
    await navigator.clipboard.writeText(t(current.replyKey))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl ring-1 ring-border sm:p-8"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  <Sparkles className="size-3" />
                  {t('demo.modalTitle')}
                </div>
                <h3 className="mt-2 font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {t('demo.scenarioLabel')}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  {t('demo.modalSubtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Scenario Tabs */}
            <div className="mt-4 flex flex-wrap gap-2">
              {scenarios.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveScenario(s.id)
                    setCopied(false)
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-all sm:text-sm ${
                    activeScenario === s.id
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'border border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Store className="size-3.5" />
                  {t(s.nameKey)}
                </button>
              ))}
            </div>

            {/* Interactive Preview Body */}
            <div className="mt-6 space-y-4">
              {/* Customer message bubble */}
              <div className="rounded-xl border border-border bg-muted/20 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('mockup.incoming')}
                </p>
                <div
                  className="mt-2 rounded-lg bg-card p-3 text-sm font-medium text-foreground shadow-sm"
                  dir={current.isRtl ? 'rtl' : 'ltr'}
                >
                  “{t(current.inquiryKey)}”
                </div>
              </div>

              {/* Verified catalog context */}
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
                <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                <div className="text-xs">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {t('demo.verifiedBadge')}:
                  </span>{' '}
                  <span className="text-foreground/90">{t(current.factsKey)}</span>
                </div>
              </div>

              {/* Generated AI reply */}
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 shadow-sm">
                <div className="flex items-center justify-between pb-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Sparkles className="size-3.5" />
                    {t('mockup.badge')}
                  </span>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                    {t('mockup.suggested')}
                  </span>
                </div>
                <p
                  className="mt-1 rounded-xl bg-card p-3.5 text-sm leading-relaxed text-foreground shadow-inner"
                  dir={current.isRtl ? 'rtl' : 'ltr'}
                >
                  {t(current.replyKey)}
                </p>
                <div className="mt-3 flex items-center justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCopy}
                    className="gap-1.5 text-xs"
                  >
                    {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                    {copied ? t('demo.copied') : t('demo.copy')}
                  </Button>
                </div>
              </div>
            </div>

            {/* Modal Footer CTA */}
            <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
              <span className="text-xs text-muted-foreground text-center sm:text-start">
                {t('demo.ctaPrompt')}
              </span>
              <Button
                size="sm"
                className="w-full sm:w-auto gap-1.5"
                render={<Link href="/register" onClick={onClose} />}
              >
                {t('demo.ctaButton')}
                <ArrowRight className={dir === 'rtl' ? 'rotate-180' : ''} data-icon="inline-end" />
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
