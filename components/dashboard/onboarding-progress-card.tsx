'use client'

import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Circle, Sparkles, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import { useApp } from '@/components/providers'

export type OnboardingStep = {
  id: string
  label: string
  description: string
  href: string
  completed: boolean
}

type OnboardingProgressCardProps = {
  steps: OnboardingStep[]
  dismissAction: () => Promise<void>
}

const AUTO_COLLAPSE_DELAY_MS = 3500

export function OnboardingProgressCard({ steps, dismissAction }: OnboardingProgressCardProps) {
  const { t } = useApp()
  const [collapsedSignature, setCollapsedSignature] = useState<string | null>(null)

  const completedCount = useMemo(
    () => steps.filter((step) => step.completed).length,
    [steps],
  )
  const totalSteps = steps.length
  const progressPercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0
  const isComplete = completedCount === totalSteps
  const completionSignature = steps.map((step) => step.completed ? '1' : '0').join('')
  const currentStepIndex = steps.findIndex((step) => !step.completed)

  useEffect(() => {
    if (!isComplete) return

    const timer = window.setTimeout(() => {
      setCollapsedSignature(completionSignature)
    }, AUTO_COLLAPSE_DELAY_MS)

    return () => {
      window.clearTimeout(timer)
    }
  }, [completionSignature, isComplete])

  if (isComplete && collapsedSignature === completionSignature) {
    return (
      <Card className="rounded-2xl border-emerald-500/30 bg-emerald-500/5 shadow-sm">
        <CardContent className="flex items-center justify-between gap-3 py-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-sm font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-4" />
            {t('form.onboarding.complete')}
          </div>
          <form action={dismissAction}>
            <Button variant="ghost" size="sm" nativeButton>
              {t('form.common.dismiss')}
            </Button>
          </form>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="rounded-2xl border-primary/20 bg-linear-to-br from-primary/10 via-primary/5 to-transparent shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className={`size-4 text-primary ${isComplete ? 'animate-bounce' : ''}`} />
          {t('form.onboarding.title')}
        </CardTitle>
        <CardDescription>
          {t('form.onboarding.desc')}
        </CardDescription>
        <CardAction className="flex items-center gap-2">
          {isComplete && (
            <Badge className="bg-emerald-500/90 text-white dark:bg-emerald-500">{t('form.onboarding.allDone')}</Badge>
          )}
          {isComplete && <form action={dismissAction}>
            <Button variant="ghost" size="icon-sm" nativeButton aria-label={t('form.onboarding.dismissAria')}>
              <X className="size-4" />
            </Button>
          </form>}
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={progressPercent}>
          <ProgressLabel className="text-sm font-medium text-foreground">
            {t('form.onboarding.progress', {
              done: String(completedCount),
              total: String(totalSteps),
            })}
          </ProgressLabel>
          <ProgressValue>
            {(_formattedValue, value) => `${value ?? progressPercent}%`}
          </ProgressValue>
        </Progress>

        <div className="space-y-2">
          {steps.map((step, index) => {
            const isCurrent = !step.completed && index === currentStepIndex
            return (
              <a
                key={step.id}
                href={step.href}
                className={`group flex items-start justify-between gap-3 rounded-xl border p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                  step.completed
                    ? 'border-emerald-500/20 bg-emerald-500/5'
                    : isCurrent
                      ? 'border-primary/40 bg-primary/10 shadow-sm'
                      : 'border-border bg-card hover:border-primary/30'
                }`}
              >
                <div className="flex min-w-0 items-start gap-2">
                  {step.completed ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle
                      className={`mt-0.5 size-4 shrink-0 ${isCurrent ? 'text-primary animate-pulse' : 'text-muted-foreground'}`}
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{step.label}</p>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                  </div>
                </div>

                {isCurrent && <Badge className="shrink-0">{t('form.common.next')}</Badge>}
              </a>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
