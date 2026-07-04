'use client'

import { Languages, Layers, Users } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useApp } from '@/components/providers'
import { Reveal } from '@/components/marketing/reveal'

export function ProblemSection() {
  const { t } = useApp()

  const problems = [
    { icon: Languages, title: t('problem.ling.title'), desc: t('problem.ling.desc') },
    { icon: Layers, title: t('problem.integ.title'), desc: t('problem.integ.desc') },
    { icon: Users, title: t('problem.resource.title'), desc: t('problem.resource.desc') },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h2 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t('problem.title')}
        </h2>
        <p className="mt-4 text-pretty text-lg text-muted-foreground">{t('problem.subtitle')}</p>
      </Reveal>

      <div className="mt-14 grid gap-6 lg:grid-cols-3">
        {problems.map((problem, i) => (
          <Reveal key={problem.title} delay={i * 0.1}>
            <Card className="h-full border-border transition-shadow hover:shadow-md">
              <CardHeader>
                <span className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <problem.icon className="size-6" />
                </span>
                <CardTitle className="mt-4 text-xl">{problem.title}</CardTitle>
                <CardDescription className="text-base leading-relaxed">
                  {problem.desc}
                </CardDescription>
              </CardHeader>
            </Card>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
