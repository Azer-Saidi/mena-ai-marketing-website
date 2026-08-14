'use client'

import { Check } from 'lucide-react'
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

  return (
    <div className="grid gap-4">
      <div className="hidden sm:block">
        <p className="text-sm font-medium text-foreground">
          {t('form.wizard.stepOf', {
            current: String(currentStep + 1),
            total: String(WIZARD_STEPS.length),
            label: stepLabel,
          })}
        </p>
        <p className="text-xs text-muted-foreground">{stepDesc}</p>
      </div>

      <div className="sm:hidden">
        <p className="text-sm font-medium text-foreground">
          {t('form.wizard.stepProgress', {
            current: String(currentStep + 1),
            total: String(WIZARD_STEPS.length),
          })}
        </p>
        <p className="text-xs text-primary">{stepLabel}</p>
      </div>

      <div className="relative px-1">
        <div className="absolute inset-x-4 top-4 h-0.5 rounded-full bg-muted" />
        <motion.div
          className="absolute top-4 h-0.5 rounded-full bg-primary start-4"
          initial={false}
          animate={{ width: `calc((100% - 2rem) * ${progress / 100})` }}
          transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        />

        <ol className="relative grid grid-cols-4 gap-2">
          {WIZARD_STEP_KEYS.map((step, index) => {
            const isComplete = completedSteps[index] || index < currentStep
            const isActive = index === currentStep

            return (
              <li key={step.id} className="flex flex-col items-center gap-2 text-center">
                <motion.div
                  layout
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                  className={cn(
                    'relative z-10 flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors',
                    isComplete
                      ? 'border-primary bg-primary text-primary-foreground'
                      : isActive
                        ? 'border-primary bg-background text-primary shadow-sm shadow-primary/20'
                        : 'border-border bg-background text-muted-foreground',
                  )}
                >
                  {isComplete && index < currentStep ? (
                    <motion.span
                      key="check"
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.25 }}
                    >
                      <Check className="size-4" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="number"
                      initial={{ scale: 0.85, opacity: 0.6 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.25 }}
                    >
                      {index + 1}
                    </motion.span>
                  )}
                </motion.div>
                <span
                  className={cn(
                    'hidden text-[11px] font-medium sm:block',
                    isActive ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  {t(step.labelKey)}
                </span>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
