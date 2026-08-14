'use client'

import { Card, CardContent } from '@/components/ui/card'
import { useApp } from '@/components/providers'
import { Reveal } from '@/components/marketing/reveal'

export function TestimonialsSection() {
  const { t } = useApp()

  const examples = [
    {
      quote: t('testimonials.example1.quote'),
      role: t('testimonials.example1.role'),
      location: t('testimonials.example1.location'),
    },
    {
      quote: t('testimonials.example2.quote'),
      role: t('testimonials.example2.role'),
      location: t('testimonials.example2.location'),
    },
    {
      quote: t('testimonials.example3.quote'),
      role: t('testimonials.example3.role'),
      location: t('testimonials.example3.location'),
    },
  ]

  return (
    <section id="customers" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h2 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t('testimonials.title')}
        </h2>
        <p className="mt-4 text-pretty text-lg text-muted-foreground">
          {t('testimonials.subtitle')}
        </p>
      </Reveal>

      <div className="mt-14 grid gap-6 lg:grid-cols-3">
        {examples.map((item, i) => (
          <Reveal key={item.role} delay={i * 0.1}>
            <Card className="h-full border-border">
              <CardContent className="flex h-full flex-col p-6">
                <p className="flex-1 text-pretty leading-relaxed text-foreground">
                  “{item.quote}”
                </p>
                <div className="mt-5 border-t border-border pt-5">
                  <p className="text-sm font-semibold text-foreground">{item.role}</p>
                  <p className="text-xs text-muted-foreground">{item.location}</p>
                </div>
              </CardContent>
            </Card>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
