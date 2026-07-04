'use client'

import { Plug, Sparkles, LineChart, ArrowRight } from 'lucide-react'
import { useApp } from '@/components/providers'
import { Reveal } from '@/components/marketing/reveal'

export function HowItWorks() {
  const { t, dir } = useApp()

  const steps = [
    { icon: Plug, title: t('how.s1.title'), desc: t('how.s1.desc') },
    { icon: Sparkles, title: t('how.s2.title'), desc: t('how.s2.desc') },
    { icon: LineChart, title: t('how.s3.title'), desc: t('how.s3.desc') },
  ]

  return (
    <section id="how" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h2 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t('how.title')}
        </h2>
        <p className="mt-4 text-pretty text-lg text-muted-foreground">{t('how.subtitle')}</p>
      </Reveal>

      <div className="mt-16 grid gap-8 lg:grid-cols-3">
        {steps.map((step, i) => (
          <Reveal key={step.title} delay={i * 0.12} className="relative">
            <div className="flex h-full flex-col items-start rounded-2xl border border-border bg-card p-7">
              <div className="flex w-full items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <step.icon className="size-6" />
                </span>
                <span className="font-heading text-5xl font-bold text-muted/70">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-xl font-semibold text-foreground">{step.title}</h3>
              <p className="mt-2 text-pretty leading-relaxed text-muted-foreground">{step.desc}</p>
            </div>
            {i < steps.length - 1 && (
              <span className="absolute -end-4 top-1/2 hidden -translate-y-1/2 text-border lg:block">
                <ArrowRight className={dir === 'rtl' ? 'size-6 rotate-180' : 'size-6'} />
              </span>
            )}
          </Reveal>
        ))}
      </div>
    </section>
  )
}
