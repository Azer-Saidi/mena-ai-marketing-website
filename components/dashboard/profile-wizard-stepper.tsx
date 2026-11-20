'use client'

import { Building2, Check, Megaphone, Package, Share2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useApp } from '@/components/providers'
import { WIZARD_STEPS } from '@/lib/business-profile/completion'
import { WIZARD_STEP_KEYS } from '@/lib/form-options'
import { cn } from '@/lib/utils'

type ProfileWizardStepperProps = {
  currentStep: number
  completedSteps: boolean[]
}

export function ProfileWizardStepper({ currentStep, completedSteps }: ProfileWizardStepperProps) {
  const { t } = useApp()
  const progress =
    WIZARD_STEPS.length > 1 ? (currentStep / (WIZARD_STEPS.length - 1)) * 100 : 0
  const stepMeta = WIZARD_STEP_KEYS[currentStep]
  const stepLabel = stepMeta ? t(stepMeta.labelKey) : ''
  const stepDesc = stepMeta ? t(stepMeta.descKey) : ''
  const icons = [Building2, Share2, Megaphone, Package] as const

  return (
    <div className="grid gap-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            {t('form.wizard.stepProgress', {
              current: String(currentStep + 1),
              total: String(WIZARD_STEPS.length),
            })}
          </p>
          <p className="mt-1 text-base font-semibold text-foreground sm:text-lg">{stepLabel}</p>
          <p className="mt-1 hidden text-sm text-muted-foreground sm:block">{stepDesc}</p>
        </div>
        <span className="shrink-0 rounded-xl border border-border/70 bg-background/80 px-3 py-2 text-xs font-semibold tabular-nums text-muted-foreground">
          {Math.round(progress)}%
        </span>
      </div>

      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        aria-label={stepLabel}
      >
        <motion.div
          className="h-full rounded-full bg-primary"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        />
      </div>

      <ol className="grid grid-cols-4 gap-2" aria-label={stepLabel}>
        {WIZARD_STEP_KEYS.map((step, index) => {
          const isComplete = completedSteps[index] || index < currentStep
          const isActive = index === currentStep
          const StepIcon = icons[index] ?? Building2

          return (
            <li key={step.id} aria-current={isActive ? 'step' : undefined} className="min-w-0">
              <div
                className={cn(
                  'flex min-h-12 items-center justify-center gap-2 rounded-xl border px-2 py-2 transition-colors sm:justify-start sm:px-3',
                  isActive
                    ? 'border-primary/30 bg-primary/10 text-primary'
                    : isComplete
                      ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
                      : 'border-border/60 bg-background/60 text-muted-foreground',
                )}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-background/80">
                  {isComplete && index < currentStep ? (
                    <Check className="size-4" />
                  ) : (
                    <StepIcon className="size-4" />
                  )}
                </span>
                <span className="hidden truncate text-xs font-medium sm:block">{t(step.labelKey)}</span>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
