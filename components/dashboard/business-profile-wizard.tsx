'use client'

import { useActionState, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Building2,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Megaphone,
  Package,
  Share2,
  Sparkles,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { saveBusinessProfile } from '@/app/dashboard/profile/actions'
import { ProfileWizardStepper } from '@/components/dashboard/profile-wizard-stepper'
import { ProductSheetSyncPanel } from '@/components/dashboard/product-sheet-sync-panel'
import { WhatsAppPhoneInput } from '@/components/dashboard/whatsapp-phone-input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  getInitialWizardStep,
  isBusinessProfileComplete,
  isWizardStepComplete,
  validateWizardStep,
  WIZARD_STEPS,
} from '@/lib/business-profile/completion'
import {
  BRAND_TONE_OPTIONS,
  CURRENCIES,
  DIALECT_OPTIONS,
  LANGUAGE_OPTIONS,
  POSTING_FREQUENCY_OPTIONS,
  PRICE_RANGE_OPTIONS,
  suggestCurrencyForCountry,
} from '@/lib/business-profile/constants'
import type { BusinessProfile, BusinessProfileFormState } from '@/lib/business-profile/types'
import { cn } from '@/lib/utils'

const initialFormState: BusinessProfileFormState = { status: 'idle', message: null }

type BusinessProfileWizardProps = {
  profile: BusinessProfile | null
  productsSyncToken: string | null
}

export function BusinessProfileWizard({ profile, productsSyncToken }: BusinessProfileWizardProps) {
  const router = useRouter()
  const [draft, setDraft] = useState<Partial<BusinessProfile>>(profile ?? {})
  const [currentStep, setCurrentStep] = useState(() => getInitialWizardStep(profile))
  const [logoPreview, setLogoPreview] = useState<string | null>(profile?.logo_url ?? null)
  const [celebrating, setCelebrating] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [state, formAction, isPending] = useActionState(saveBusinessProfile, initialFormState)
  const [pendingIntent, setPendingIntent] = useState<'next' | 'complete' | null>(null)

  const stepValidation = useMemo(
    () => validateWizardStep(currentStep, draft),
    [currentStep, draft],
  )

  const completedSteps = useMemo(
    () => WIZARD_STEPS.map((_, index) => isWizardStepComplete(index, draft)),
    [draft],
  )

  const profileComplete = useMemo(() => isBusinessProfileComplete(draft), [draft])
  const isLastStep = currentStep === WIZARD_STEPS.length - 1

  useEffect(() => {
    if (state.status === 'success' && pendingIntent === 'next') {
      setCurrentStep((step) => Math.min(step + 1, WIZARD_STEPS.length - 1))
      setPendingIntent(null)
    }
  }, [state.status, pendingIntent])

  useEffect(() => {
    if (state.status === 'complete') {
      setCelebrating(true)
      const timer = window.setTimeout(() => {
        router.push('/dashboard')
      }, 2200)
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [state.status, router])

  function patchField<K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  function handleCountryChange(value: string) {
    setDraft((prev) => {
      const suggested = suggestCurrencyForCountry(value)
      return {
        ...prev,
        country: value,
        currency: suggested && !prev.currency ? suggested : prev.currency ?? null,
      }
    })
  }

  function handleLogoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setLogoPreview(URL.createObjectURL(file))
  }

  function buildFormData(intent: 'next' | 'complete'): FormData {
    const fd = new FormData()
    fd.set('wizard_intent', intent)
    fd.set('logo_url', draft.logo_url ?? '')
    fd.set('business_name', draft.business_name ?? '')
    fd.set('industry', draft.industry ?? '')
    fd.set('country', draft.country ?? '')
    fd.set('city', draft.city ?? '')
    fd.set('whatsapp_number', draft.whatsapp_number ?? '')
    fd.set('instagram_handle', draft.instagram_handle ?? '')
    fd.set('facebook_page', draft.facebook_page ?? '')
    fd.set('tiktok_handle', draft.tiktok_handle ?? '')
    fd.set('primary_language', draft.primary_language ?? 'ar')
    fd.set('arabic_dialect', draft.arabic_dialect ?? '')
    fd.set('brand_tone', draft.brand_tone ?? '')
    fd.set('target_customers', draft.target_customers ?? '')
    fd.set('business_description', draft.business_description ?? '')
    fd.set('currency', draft.currency ?? '')
    fd.set('price_range', draft.price_range ?? '')
    fd.set('avoid_mentioning', draft.avoid_mentioning ?? '')
    fd.set('posting_frequency', draft.posting_frequency ?? '')
    fd.set('operating_hours', draft.operating_hours ?? '')
    fd.set('sheet_url', draft.sheet_url ?? '')

    const logoFile = fileInputRef.current?.files?.[0]
    if (logoFile && logoFile.size > 0) {
      fd.set('logo', logoFile)
    }

    return fd
  }

  function handleNext() {
    if (!stepValidation.canProceed) return
    setPendingIntent('next')
    formAction(buildFormData('next'))
  }

  function handleBack() {
    setCurrentStep((step) => Math.max(step - 1, 0))
  }

  function handleComplete() {
    if (!profileComplete) return
    setPendingIntent('complete')
    formAction(buildFormData('complete'))
  }

  const stepIcons = [Building2, Share2, Megaphone, Package] as const
  const StepIcon = stepIcons[currentStep] ?? Sparkles

  return (
    <div className="relative grid gap-6">
      <Card className="rounded-2xl border-primary/20 bg-linear-to-br from-primary/10 via-primary/5 to-transparent shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-primary" />
            Business profile setup
          </CardTitle>
          <CardDescription>
            Complete the required steps to unlock Post Generator, Reply Bot, and Visual Studio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileWizardStepper currentStep={currentStep} completedSteps={completedSteps} />
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-2xl border-border/50 shadow-sm">
        <CardHeader className="border-b border-border/40 bg-muted/20">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary">
              <StepIcon className="size-5" />
            </div>
            <div>
              <CardTitle className="text-lg">{WIZARD_STEPS[currentStep]?.label}</CardTitle>
              <CardDescription className="mt-1">{WIZARD_STEPS[currentStep]?.description}</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.32, ease: [0.4, 0, 0.2, 1] }}
              className="grid gap-6"
            >
              {currentStep === 0 && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Business name *" htmlFor="business_name">
                      <Input
                        id="business_name"
                        value={draft.business_name ?? ''}
                        onChange={(e) => patchField('business_name', e.target.value)}
                        placeholder="Layla Beauty Salon"
                      />
                    </FormField>
                    <FormField label="Industry *" htmlFor="industry">
                      <Input
                        id="industry"
                        value={draft.industry ?? ''}
                        onChange={(e) => patchField('industry', e.target.value)}
                        placeholder="Beauty salon, restaurant, retail…"
                      />
                    </FormField>
                  </div>

                  <div className="rounded-xl border border-dashed border-primary/25 bg-primary/5 p-4">
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex size-20 items-center justify-center overflow-hidden rounded-2xl border border-border bg-background">
                        {logoPreview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={logoPreview} alt="Business logo preview" className="size-full object-cover" />
                        ) : (
                          <ImagePlus className="size-7 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-foreground">Logo or photo</p>
                          <Badge variant="secondary">Optional</Badge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Upload your brand mark so future visuals stay on-brand.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                            Choose image
                          </Button>
                          {logoPreview && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setLogoPreview(null)
                                patchField('logo_url', null)
                                if (fileInputRef.current) fileInputRef.current.value = ''
                              }}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          onChange={handleLogoChange}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 rounded-xl border border-border/50 bg-muted/10 p-4 sm:grid-cols-2">
                    <FormField label="Country *" htmlFor="country">
                      <Input
                        id="country"
                        value={draft.country ?? ''}
                        onChange={(e) => handleCountryChange(e.target.value)}
                        placeholder="Tunisia"
                      />
                    </FormField>
                    <FormField label="City" htmlFor="city" hint="Optional">
                      <Input
                        id="city"
                        value={draft.city ?? ''}
                        onChange={(e) => patchField('city', e.target.value)}
                        placeholder="Tunis"
                      />
                    </FormField>
                  </div>
                </>
              )}

              {currentStep === 1 && (
                <div className="grid gap-5">
                  <WhatsAppPhoneInput
                    value={draft.whatsapp_number ?? null}
                    countryHint={draft.country ?? null}
                    onChange={(nextValue) => patchField('whatsapp_number', nextValue)}
                    registerFieldNames={false}
                  />
                  <div className="grid gap-4 rounded-xl border border-border/50 bg-muted/10 p-4 sm:grid-cols-2">
                    <FormField label="Instagram handle" htmlFor="instagram_handle" hint="Optional">
                      <Input
                        id="instagram_handle"
                        value={draft.instagram_handle ?? ''}
                        onChange={(e) => patchField('instagram_handle', e.target.value)}
                        placeholder="@yourbusiness"
                      />
                    </FormField>
                    <FormField label="Facebook page" htmlFor="facebook_page" hint="Optional">
                      <Input
                        id="facebook_page"
                        value={draft.facebook_page ?? ''}
                        onChange={(e) => patchField('facebook_page', e.target.value)}
                        placeholder="facebook.com/yourpage"
                      />
                    </FormField>
                    <FormField label="TikTok handle" htmlFor="tiktok_handle" hint="Optional" className="sm:col-span-2">
                      <Input
                        id="tiktok_handle"
                        value={draft.tiktok_handle ?? ''}
                        onChange={(e) => patchField('tiktok_handle', e.target.value)}
                        placeholder="@yourbusiness"
                      />
                    </FormField>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="grid gap-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField
                      label="Primary language *"
                      id="primary_language"
                      value={draft.primary_language ?? 'ar'}
                      onChange={(value) => patchField('primary_language', value as BusinessProfile['primary_language'])}
                      options={LANGUAGE_OPTIONS}
                    />
                    <SelectField
                      label="Arabic dialect"
                      id="arabic_dialect"
                      value={draft.arabic_dialect ?? 'maghrebi'}
                      onChange={(value) => patchField('arabic_dialect', value)}
                      options={DIALECT_OPTIONS}
                      hint="Optional"
                    />
                    <SelectField
                      label="Brand tone"
                      id="brand_tone"
                      value={draft.brand_tone ?? 'friendly'}
                      onChange={(value) => patchField('brand_tone', value)}
                      options={BRAND_TONE_OPTIONS}
                      hint="Optional"
                    />
                  </div>

                  <FormField label="Target customers" htmlFor="target_customers" hint="Optional">
                    <Textarea
                      id="target_customers"
                      value={draft.target_customers ?? ''}
                      onChange={(e) => patchField('target_customers', e.target.value)}
                      placeholder="Busy professionals, young parents, local shoppers, tourists…"
                      className="min-h-24"
                    />
                  </FormField>

                  <FormField label="Business description *" htmlFor="business_description">
                    <Textarea
                      id="business_description"
                      value={draft.business_description ?? ''}
                      onChange={(e) => patchField('business_description', e.target.value)}
                      placeholder="What you sell, what makes you different, and what customers should remember."
                      className="min-h-32"
                    />
                  </FormField>

                  <div className="grid gap-4 rounded-xl border border-border/50 bg-muted/10 p-4 sm:grid-cols-2">
                    <SelectField
                      label="Currency"
                      id="currency"
                      value={draft.currency ?? ''}
                      onChange={(value) => patchField('currency', value || null)}
                      options={CURRENCIES}
                      placeholder="Select currency"
                      allowEmpty
                      hint="Optional"
                    />
                    <SelectField
                      label="Price positioning"
                      id="price_range"
                      value={draft.price_range ?? ''}
                      onChange={(value) =>
                        patchField('price_range', (value || null) as BusinessProfile['price_range'])
                      }
                      options={PRICE_RANGE_OPTIONS}
                      placeholder="Select range"
                      allowEmpty
                      hint="Optional"
                    />
                  </div>

                  <FormField label="Avoid mentioning" htmlFor="avoid_mentioning" hint="Optional — competitor names, banned words, or sensitive topics.">
                    <Input
                      id="avoid_mentioning"
                      value={draft.avoid_mentioning ?? ''}
                      onChange={(e) => patchField('avoid_mentioning', e.target.value)}
                      placeholder="Competitor X, discount guarantees, political topics…"
                    />
                  </FormField>
                </div>
              )}

              {currentStep === 3 && (
                <div className="grid gap-5">
                  <p className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
                    Everything on this step is optional — add what you have now, or skip and fill in later.
                  </p>

                  <SelectField
                    label="Posting frequency"
                    id="posting_frequency"
                    value={draft.posting_frequency ?? ''}
                    onChange={(value) =>
                      patchField('posting_frequency', (value || null) as BusinessProfile['posting_frequency'])
                    }
                    options={POSTING_FREQUENCY_OPTIONS}
                    placeholder="Select frequency"
                    allowEmpty
                    hint="Optional"
                  />

                  <FormField label="Operating hours" htmlFor="operating_hours" hint="Optional — helps Reply Bot adjust tone outside business hours.">
                    <Input
                      id="operating_hours"
                      value={draft.operating_hours ?? ''}
                      onChange={(e) => patchField('operating_hours', e.target.value)}
                      placeholder="Sat–Thu 9am–7pm, Fri closed"
                    />
                  </FormField>

                  <ProductSheetSyncPanel
                    syncToken={productsSyncToken}
                    sheetUrl={draft.sheet_url ?? null}
                    lastSyncedAt={draft.last_synced_at ?? null}
                    onSheetUrlChange={(value) => patchField('sheet_url', value || null)}
                  />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </CardContent>
      </Card>

      <div className="sticky bottom-4 z-10 rounded-2xl border border-border/60 bg-card/95 p-4 shadow-lg backdrop-blur-md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-h-5 text-sm">
            {!stepValidation.canProceed && stepValidation.reason && (
              <p className="text-destructive">{stepValidation.reason}</p>
            )}
            {state.status === 'error' && state.message && (
              <p className="text-destructive">{state.message}</p>
            )}
            {state.status === 'success' && state.message && !celebrating && (
              <p className="text-emerald-700 dark:text-emerald-300">{state.message}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 rtl:flex-row-reverse">
            <Button
              type="button"
              variant="outline"
              disabled={currentStep === 0 || isPending}
              onClick={handleBack}
            >
              Back
            </Button>

            {!isLastStep ? (
              <Button
                type="button"
                disabled={!stepValidation.canProceed || isPending}
                onClick={handleNext}
                className="gap-2 shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30"
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  'Next'
                )}
              </Button>
            ) : (
              <Button
                type="button"
                disabled={!profileComplete || isPending}
                onClick={handleComplete}
                className="gap-2 shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30"
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  'Complete setup'
                )}
              </Button>
            )}
          </div>
        </div>

        {isLastStep && !profileComplete && (
          <p className="mt-2 text-xs text-muted-foreground">
            Finish required fields in earlier steps before completing setup.
          </p>
        )}
      </div>

      <AnimatePresence>
        {celebrating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
              className="max-w-md rounded-2xl border border-emerald-500/30 bg-card p-8 text-center shadow-xl"
            >
              <motion.div
                initial={{ scale: 0.5, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.05 }}
                className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
              >
                <CheckCircle2 className="size-9" />
              </motion.div>
              <h2 className="font-heading text-xl font-bold text-foreground">Profile complete!</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Post Generator, Reply Bot, and Visual Studio are now unlocked.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function FormField({
  label,
  htmlFor,
  hint,
  className,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('grid gap-2', className)}>
      <Label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {children}
    </div>
  )
}

function SelectField({
  label,
  id,
  value,
  onChange,
  options,
  placeholder,
  hint,
  allowEmpty = false,
}: {
  label: string
  id: string
  value: string
  onChange: (value: string) => void
  options: readonly (readonly [string, string])[]
  placeholder?: string
  hint?: string
  allowEmpty?: boolean
}) {
  return (
    <FormField label={label} htmlFor={id} hint={hint}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-all focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 hover:border-border/80 dark:bg-input/30"
      >
        {allowEmpty && <option value="">{placeholder ?? 'Select…'}</option>}
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </FormField>
  )
}
