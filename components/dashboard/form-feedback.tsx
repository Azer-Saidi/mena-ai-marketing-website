import * as React from 'react'
import { cn } from '@/lib/utils'

export function FormFeedback({
  children,
  variant = 'error',
  className,
}: {
  children: React.ReactNode
  variant?: 'error' | 'success' | 'notice'
  className?: string
}) {
  const variantClassName = {
    error: 'border-destructive/30 bg-destructive/5 text-destructive',
    success: 'border-primary/20 bg-primary/5 text-primary',
    notice: 'border-border bg-muted/40 text-muted-foreground',
  }[variant]

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
      className={cn('rounded-xl border p-3 text-sm', variantClassName, className)}
    >
      {children}
    </div>
  )
}
