'use client'

import Image from 'next/image'
import { Star } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { useApp } from '@/components/providers'
import { Reveal } from '@/components/marketing/reveal'

export function TestimonialsSection() {
  const { t } = useApp()

  const testimonials = [
    {
      name: 'Layla Hassan',
      role: 'Owner, Cairo Sweets Bakery',
      location: 'Cairo, Egypt',
      avatar: '/testimonials/layla.png',
      quote:
        'The Egyptian dialect replies feel like they came from me. My WhatsApp inquiries doubled in the first month without hiring anyone.',
      stat: '+118% inquiries',
    },
    {
      name: 'Omar Al-Farsi',
      role: 'Founder, Marina Boutique',
      location: 'Dubai, UAE',
      avatar: '/testimonials/omar.png',
      quote:
        'Managing Instagram and WhatsApp used to eat my whole morning. Now the extension drafts everything in Khaleeji and I just approve.',
      stat: '6 hrs saved / week',
    },
    {
      name: 'Yasmine Benali',
      role: 'Director, Casablanca Consulting',
      location: 'Casablanca, Morocco',
      avatar: '/testimonials/yasmine.png',
      quote:
        'Finally an AI that writes proper Maghrebi Arabic and French. The visual studio gets our RTL typography right every single time.',
      stat: '3x content output',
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
        {testimonials.map((item, i) => (
          <Reveal key={item.name} delay={i * 0.1}>
            <Card className="h-full border-border">
              <CardContent className="flex h-full flex-col p-6">
                <div className="flex gap-0.5 text-accent">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} className="size-4 fill-current" />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-pretty leading-relaxed text-foreground">
                  “{item.quote}”
                </p>
                <div className="mt-5 inline-flex w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {item.stat}
                </div>
                <div className="mt-5 flex items-center gap-3 border-t border-border pt-5">
                  <Image
                    src={item.avatar || '/placeholder-user.jpg'}
                    alt={`Portrait of ${item.name}, ${item.role} in ${item.location}`}
                    width={44}
                    height={44}
                    sizes="44px"
                    className="size-11 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.role} · {item.location}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
