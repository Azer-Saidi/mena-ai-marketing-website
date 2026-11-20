'use client'

import { MessageSquare, Puzzle, ImageIcon, Link2, Check, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useApp } from '@/components/providers'
import { Reveal } from '@/components/marketing/reveal'
import { cn } from '@/lib/utils'

function DialectVisual() {
  const { t } = useApp()
  const dialects = [
    { label: 'Egyptian', text: 'أهلاً! المنتج ده متوفر النهاردة وهيعجبك جداً 😍', active: true },
    { label: 'Khaleeji', text: 'هلا والله! هالمنتج متوفر بالمخزون وبيعجبج وايد ✨', active: false },
    { label: 'Maghrebi', text: 'أهلا! هاد المنتج راه واجد دابا وغادي يعجبك بزاف 🌿', active: false },
  ]
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <Badge variant="secondary" className="w-fit">{t('features.exampleOutput')}</Badge>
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
            'rounded-xl border px-3 py-2.5 text-sm leading-relaxed',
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
  const { t } = useApp()
  const channels = [
    { platform: 'WhatsApp Web', status: t('features.channel.whatsapp'), supported: true },
    { platform: 'Instagram DMs', status: t('features.channel.manual'), supported: false },
    { platform: 'Facebook Messenger', status: t('features.channel.manual'), supported: false },
  ]

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      {channels.map((ch) => (
        <div
          key={ch.platform}
          className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-3"
        >
          <span className="text-sm font-medium text-foreground">{ch.platform}</span>
          <span
            className={cn(
              'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
              ch.supported
                ? 'bg-primary/10 text-primary'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {ch.supported ? <Check className="size-3.5" /> : null}
            {ch.status}
          </span>
        </div>
      ))}
    </div>
  )
}

function VisualStudioVisual() {
  const { t } = useApp()
  return (
    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="col-span-2"><Badge variant="secondary">{t('features.exampleOutput')}</Badge></div>
      <div className="col-span-2 flex aspect-[16/7] items-center justify-center rounded-xl bg-primary/10">
        <span dir="rtl" className="font-heading text-2xl font-bold text-primary">
          عروض رمضان المبارك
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
  const { t } = useApp()
  return (
    <div className="flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-emerald-600" />
          <span className="text-xs font-semibold text-foreground">{t('features.catalog.grounded')}</span>
        </div>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">{t('features.exampleOutput')}</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-muted/20 p-3">
          <p className="text-[11px] font-medium text-muted-foreground">{t('features.catalog.example')}</p>
          <p className="mt-1 font-heading text-sm font-bold text-foreground">{t('features.catalog.product')}</p>
        </div>
        <div className="rounded-xl border border-border bg-muted/20 p-3">
          <p className="text-[11px] font-medium text-muted-foreground">{t('features.catalog.example')}</p>
          <p className="mt-1 font-heading text-sm font-bold text-foreground">{t('features.catalog.price')}</p>
        </div>
      </div>
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs leading-relaxed text-foreground" dir="auto">
        {t('features.catalog.reply')}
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
