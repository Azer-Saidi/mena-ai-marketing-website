'use client'

import { Check } from 'lucide-react'
import { motion } from 'motion/react'
import { WIZARD_STEPS } from '@/lib/business-profile/completion'
import { cn } from '@/lib/utils'

type ProfileWizardStepperProps = {
  currentStep: number
  completedSteps: boolean[]
}

export function ProfileWizardStepper({ currentStep, completedSteps }: ProfileWizardStepperProps) {
  const progress =
    WIZARD_STEPS.length > 1 ? (currentStep / (WIZARD_STEPS.length - 1)) * 100 : 0

  return (
    <div className="grid gap-4">
      <div className="hidden sm:block">
        <p className="text-sm font-medium text-foreground">
          Step {currentStep + 1} of {WIZARD_STEPS.length}: {WIZARD_STEPS[currentStep]?.label}
        </p>
        <p className="text-xs text-muted-foreground">{WIZARD_STEPS[currentStep]?.description}</p>
      </div>

      <div className="sm:hidden">
        <p className="text-sm font-medium text-foreground">
          Step {currentStep + 1} of {WIZARD_STEPS.length}
        </p>
        <p className="text-xs text-primary">{WIZARD_STEPS[currentStep]?.label}</p>
      </div>

      <div className="relative px-1">
        <div className="absolute left-4 right-4 top-4 h-0.5 rounded-full bg-muted rtl:left-4 rtl:right-4" />
        <motion.div
          className="absolute top-4 h-0.5 rounded-full bg-primary ltr:left-4 rtl:right-4"
          initial={false}
          animate={{ width: `calc((100% - 2rem) * ${progress / 100})` }}
          transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        />

        <ol className="relative grid grid-cols-4 gap-2">
          {WIZARD_STEPS.map((step, index) => {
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
                  {step.label}
                </span>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
