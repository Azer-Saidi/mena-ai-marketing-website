'use client'

import { MessageSquare, Puzzle, ImageIcon, Link2, Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useApp } from '@/components/providers'
import { Reveal } from '@/components/marketing/reveal'
import { cn } from '@/lib/utils'

function DialectVisual() {
  const dialects = [
    { label: 'Egyptian', text: 'أهلاً! المنتج ده هيعجبك جداً 😍', active: true },
    { label: 'Khaleeji', text: 'هلا والله! هالمنتج بيعجبج وايد', active: false },
    { label: 'Maghrebi', text: 'أهلا! هاد المنتج غادي يعجبك بزاف', active: false },
  ]
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap gap-2">
        {dialects.map((d) => (
          <span
            key={d.label}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium',
              d.active
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {d.label}
          </span>
        ))}
      </div>
      {dialects.map((d) => (
        <div
          key={d.label}
          dir="rtl"
          className={cn(
            'rounded-xl border px-3 py-2.5 text-sm',
            d.active
              ? 'border-primary/30 bg-primary/5 text-foreground'
              : 'border-border bg-muted/40 text-muted-foreground',
          )}
        >
          {d.text}
        </div>
      ))}
    </div>
  )
}

function ExtensionVisual() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      {['WhatsApp Web', 'Instagram DMs', 'Facebook Messenger'].map((platform, i) => (
        <div
          key={platform}
          className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-3"
        >
          <span className="text-sm font-medium text-foreground">{platform}</span>
          <span
            className={cn(
              'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
              i < 2 ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
            )}
          >
            {i < 2 ? <Check className="size-3.5" /> : null}
            {i < 2 ? 'AI Reply on' : 'Connect'}
          </span>
        </div>
      ))}
    </div>
  )
}

function VisualStudioVisual() {
  return (
    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="col-span-2 flex aspect-[16/7] items-center justify-center rounded-xl bg-primary/10">
        <span dir="rtl" className="font-heading text-2xl font-bold text-primary">
          عروض رمضان
        </span>
      </div>
      {['Sand', 'Emerald', 'Midnight', 'Gold'].map((preset, i) => (
        <div
          key={preset}
          className={cn(
            'flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium',
            i === 1 ? 'border-primary bg-primary/5 text-foreground' : 'border-border text-muted-foreground',
          )}
        >
          <span
            className={cn(
              'size-4 rounded',
              i === 0 && 'bg-accent',
              i === 1 && 'bg-primary',
              i === 2 && 'bg-foreground',
              i === 3 && 'bg-accent/70',
            )}
          />
          {preset}
        </div>
      ))}
    </div>
  )
}

function GrowthVisual() {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground">
        <span className="text-sm font-medium">wa.me/menaai · Ramadan promo</span>
        <span className="text-sm font-bold">Copy</span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Clicks', value: '1,284' },
          { label: 'Inquiries', value: '312' },
          { label: 'Conv. rate', value: '24%' },
        ].map((m) => (
          <div key={m.label} className="rounded-xl bg-muted/40 px-3 py-3 text-center">
            <p className="font-heading text-xl font-bold text-foreground">{m.value}</p>
            <p className="text-xs text-muted-foreground">{m.label}</p>
          </div>
        ))}
      </div>
      <div className="flex items-end gap-1.5">
        {[40, 55, 45, 70, 60, 85, 100].map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-t bg-primary/70"
            style={{ height: `${h * 0.5}px` }}
          />
        ))}
      </div>
    </div>
  )
}

export function FeaturesSection() {
  const { t } = useApp()

  const features = [
    {
      icon: MessageSquare,
      tag: t('features.f1.tag'),
      title: t('features.f1.title'),
      desc: t('features.f1.desc'),
      visual: <DialectVisual />,
    },
    {
      icon: Puzzle,
      tag: t('features.f2.tag'),
      title: t('features.f2.title'),
      desc: t('features.f2.desc'),
      visual: <ExtensionVisual />,
    },
    {
      icon: ImageIcon,
      tag: t('features.f3.tag'),
      title: t('features.f3.title'),
      desc: t('features.f3.desc'),
      visual: <VisualStudioVisual />,
    },
    {
      icon: Link2,
      tag: t('features.f4.tag'),
      title: t('features.f4.title'),
      desc: t('features.f4.desc'),
      visual: <GrowthVisual />,
    },
  ]

  return (
    <section id="features" className="scroll-mt-16 bg-muted/30 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t('features.title')}
          </h2>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">
            {t('features.subtitle')}
          </p>
        </Reveal>

        <div className="mt-16 flex flex-col gap-16 lg:gap-24">
          {features.map((feature, i) => (
            <Reveal key={feature.title}>
              <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
                <div className={cn(i % 2 === 1 && 'lg:order-2')}>
                  <Badge variant="secondary" className="gap-1.5">
                    <feature.icon className="size-3.5" />
                    {feature.tag}
                  </Badge>
                  <h3 className="mt-4 text-balance font-heading text-2xl font-bold text-foreground sm:text-3xl">
                    {feature.title}
                  </h3>
                  <p className="mt-4 text-pretty text-lg leading-relaxed text-muted-foreground">
                    {feature.desc}
                  </p>
                </div>
                <div className={cn(i % 2 === 1 && 'lg:order-1')}>{feature.visual}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
