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
      cta: t('pricing.cta.free'),
      highlight: false,
      features: [
        '10 AI posts / month',
        'Basic browser extension',
        'Standard Arabic + English',
        '1 connected channel',
        'Community support',
      ],
    },
    {
      name: t('pricing.growth.name'),
      desc: t('pricing.growth.desc'),
      price: '$19',
      badge: t('pricing.growth.badge'),
      cta: t('pricing.cta.growth'),
      highlight: true,
      features: [
        'Unlimited AI posts',
        'All dialects (Egyptian, Khaleeji, Maghrebi)',
        'Visual AI Studio + image generation',
        'Up to 5 connected channels',
        'WhatsApp growth analytics',
        'Priority support',
      ],
    },
    {
      name: t('pricing.ent.name'),
      desc: t('pricing.ent.desc'),
      price: '$99',
      cta: t('pricing.cta.ent'),
      highlight: false,
      features: [
        'Everything in Growth',
        'Multi-client management',
        'Custom brand voice training',
        'Unlimited channels & seats',
        'Dedicated success manager',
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
                    {tier.price}
                  </span>
                  {tier.price !== '$0' && (
                    <span className="pb-1 text-sm text-muted-foreground">{t('pricing.month')}</span>
                  )}
                </div>
                <Button
                  className="mt-6 w-full"
                  variant={tier.highlight ? 'default' : 'outline'}
                  render={<Link href="/register" />}
                >
                  {tier.cta}
                </Button>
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
