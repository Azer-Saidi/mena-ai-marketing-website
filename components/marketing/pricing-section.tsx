'use client'

import Link from 'next/link'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useApp } from '@/components/providers'
import { Reveal } from '@/components/marketing/reveal'
import { cn } from '@/lib/utils'

export function PricingSection() {
  const { t } = useApp()

  const tiers = [
    {
      name: t('pricing.free.name'),
      desc: t('pricing.free.desc'),
      price: '$0',
      available: true,
      cta: t('pricing.cta.free'),
      highlight: false,
      features: [
        t('pricing.feature.free.posts'),
        t('pricing.free.replies'),
        t('pricing.feature.free.extension'),
        t('pricing.feature.free.languages'),
        t('pricing.feature.free.channel'),
      ],
    },
    {
      name: t('pricing.growth.name'),
      desc: t('pricing.growth.desc'),
      price: null,
      available: false,
      badge: t('pricing.comingSoon'),
      highlight: true,
      features: [
        t('pricing.feature.growth.posts'),
        t('pricing.feature.growth.dialects'),
        t('pricing.feature.growth.visuals'),
        t('pricing.feature.growth.channels'),
        t('pricing.feature.growth.analytics'),
        t('pricing.feature.growth.support'),
      ],
    },
    {
      name: t('pricing.ent.name'),
      desc: t('pricing.ent.desc'),
      price: null,
      available: false,
      badge: t('pricing.comingSoon'),
      highlight: false,
      features: [
        t('pricing.feature.ent.all'),
        t('pricing.feature.ent.multi'),
        t('pricing.feature.ent.voice'),
        t('pricing.feature.ent.unlimited'),
        t('pricing.feature.ent.manager'),
      ],
    },
  ]

  return (
    <section id="pricing" className="scroll-mt-16 bg-muted/30 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t('pricing.title')}
          </h2>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">{t('pricing.subtitle')}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t('pricing.plannedNote')}</p>
        </Reveal>

        <div className="mt-14 grid items-start gap-6 lg:grid-cols-3">
          {tiers.map((tier, i) => (
            <Reveal key={tier.name} delay={i * 0.08}>
              <div
                className={cn(
                  'relative flex h-full flex-col rounded-2xl border bg-card p-7',
                  tier.highlight
                    ? 'border-primary shadow-xl shadow-primary/10 lg:scale-[1.03]'
                    : 'border-border',
                )}
              >
                {tier.badge && (
                  <Badge className="absolute -top-3 start-7">{tier.badge}</Badge>
                )}
                <h3 className="text-lg font-semibold text-foreground">{tier.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{tier.desc}</p>
                <div className="mt-5 flex items-end gap-1">
                  <span className="font-heading text-4xl font-bold text-foreground">
                    {tier.price ?? t('pricing.comingSoon')}
                  </span>
                  {tier.price && tier.price !== '$0' && (
                    <span className="pb-1 text-sm text-muted-foreground">{t('pricing.month')}</span>
                  )}
                </div>
                {tier.available && tier.cta && (
                  <Button
                    className="mt-6 w-full"
                    variant={tier.highlight ? 'default' : 'outline'}
                    render={<Link href="/register" />}
                  >
                    {tier.cta}
                  </Button>
                )}
                <ul className="mt-7 flex flex-col gap-3">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-foreground">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
