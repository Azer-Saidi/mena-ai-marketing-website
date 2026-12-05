'use client'

import { startTransition, useActionState, useEffect, useMemo, useRef, useState } from 'react'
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
import { useApp } from '@/components/providers'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  getInitialWizardStep,
  isBusinessProfileComplete,
  isWizardStepComplete,
  validateWizardStep,
  WIZARD_FIELD_KEYS,
  WIZARD_STEPS,
  type StepValidation,
} from '@/lib/business-profile/completion'
import { suggestCurrencyForCountry } from '@/lib/business-profile/constants'
import { AI_CONTEXT_FIELD_LIMITS } from '@/lib/ai/context-limits.mjs'
import type { BusinessProfile, BusinessProfileFormState } from '@/lib/business-profile/types'
import { WIZARD_STEP_KEYS } from '@/lib/form-options'
import type { TranslationKey } from '@/lib/i18n'
import { resolveWhatsAppMessage } from '@/lib/resolve-whatsapp-message'
import {
  WIZARD_BRAND_TONES,
  WIZARD_CURRENCY_CODES,
  WIZARD_DIALECTS,
  WIZARD_LANGUAGES,
  WIZARD_POSTING_FREQUENCIES,
  WIZARD_PRICE_RANGES,
  wizardCurrencyKey,
} from '@/lib/wizard-options'
import { cn } from '@/lib/utils'

const initialFormState: BusinessProfileFormState = { status: 'idle', message: null }

type BusinessProfileWizardProps = {
  profile: BusinessProfile | null
  productsSyncToken: string | null
}

export function BusinessProfileWizard({ profile, productsSyncToken }: BusinessProfileWizardProps) {
  const { t } = useApp()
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
  const stepMeta = WIZARD_STEP_KEYS[currentStep]

  const validationMessage = useMemo(
    () => resolveStepValidationMessage(stepValidation, t),
    [stepValidation, t],
  )

  const formMessage = useMemo(() => {
    if (state.messageKey) return t(state.messageKey)
    return state.message
  }, [state.message, state.messageKey, t])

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
    const countryCode = (draft.country ?? '').trim().toLowerCase()
    const suggestedWeekStart = ['saudi arabia', 'saudi', 'bahrain', 'qatar'].includes(countryCode) ? 0 : 1
    fd.set('first_day_of_week', String(draft.first_day_of_week ?? suggestedWeekStart))
    fd.set('customer_message_retention_days', String(draft.customer_message_retention_days ?? 30))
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
    startTransition(() => {
      formAction(buildFormData('next'))
    })
  }

  function handleBack() {
    setCurrentStep((step) => Math.max(step - 1, 0))
  }

  function handleComplete() {
    if (!profileComplete) return
    setPendingIntent('complete')
    startTransition(() => {
      formAction(buildFormData('complete'))
    })
  }

  const stepIcons = [Building2, Share2, Megaphone, Package] as const
  const StepIcon = stepIcons[currentStep] ?? Sparkles
  const optionalHint = t('form.common.optional')

  return (
    <div className="relative mx-auto grid w-full max-w-5xl gap-5 sm:gap-6">
      <Card className="overflow-hidden rounded-[1.75rem] border-primary/15 bg-linear-to-br from-primary/10 via-primary/5 to-card shadow-sm">
        <CardHeader className="px-5 pb-3 pt-5 sm:px-7 sm:pt-7">
          <CardTitle className="flex items-center gap-3 text-base sm:text-lg">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/20">
              <Sparkles className="size-4" />
            </span>
            {t('form.wizard.title')}
          </CardTitle>
          <CardDescription className="max-w-2xl leading-6 sm:ps-[3.25rem]">{t('form.wizard.subtitle')}</CardDescription>
          <CardDescription className="max-w-2xl leading-6 sm:ps-[3.25rem]">{t('form.wizard.aiContextDisclosure')}</CardDescription>
        </CardHeader>
        <CardContent className="px-5 pb-5 sm:px-7 sm:pb-7">
          <ProfileWizardStepper currentStep={currentStep} completedSteps={completedSteps} />
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-[1.75rem] border-border/70 bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 bg-muted/15 px-5 py-5 sm:px-8 sm:py-6">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/10">
              <StepIcon className="size-5" />
            </div>
            <div className="min-w-0 pt-0.5">
              <CardTitle className="text-lg sm:text-xl">
                {stepMeta ? t(stepMeta.labelKey) : ''}
              </CardTitle>
              <CardDescription className="mt-1 max-w-2xl leading-6">
                {stepMeta ? t(stepMeta.descKey) : ''}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 pt-6 sm:p-8 [&_input:not([type=file])]:h-11 [&_input:not([type=file])]:rounded-xl [&_input:not([type=file])]:border-border/80 [&_input:not([type=file])]:bg-background/70 [&_input:not([type=file])]:px-3.5 [&_textarea]:rounded-xl [&_textarea]:border-border/80 [&_textarea]:bg-background/70 [&_textarea]:px-3.5 [&_textarea]:py-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
              className="grid gap-6"
            >
              {currentStep === 0 && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      label={`${t('form.wizard.field.businessName')} *`}
                      htmlFor="business_name"
                    >
                      <Input
                        id="business_name"
                        value={draft.business_name ?? ''}
                        onChange={(e) => patchField('business_name', e.target.value)}
                        placeholder={t('form.wizard.placeholder.businessName')}
                      />
                    </FormField>
                    <FormField label={`${t('form.wizard.field.industry')} *`} htmlFor="industry">
                      <Input
                        id="industry"
                        value={draft.industry ?? ''}
                        onChange={(e) => patchField('industry', e.target.value)}
                        placeholder={t('form.wizard.placeholder.industry')}
                      />
                    </FormField>
                  </div>

                  <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/[0.035] p-4 sm:p-5">
                    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/70 bg-background shadow-sm">
                        {logoPreview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={logoPreview}
                            alt={t('form.wizard.logo.alt')}
                            className="size-full object-cover"
                          />
                        ) : (
                          <ImagePlus className="size-7 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-foreground">{t('form.wizard.logo.title')}</p>
                          <Badge variant="secondary">{optionalHint}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">{t('form.wizard.logo.desc')}</p>
                        <div className="mt-3 flex flex-wrap gap-2 rtl:flex-row-reverse">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            {t('form.wizard.logo.choose')}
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
                              {t('form.common.remove')}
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

                  <div className="grid gap-4 rounded-2xl border border-border/60 bg-muted/15 p-4 sm:grid-cols-2 sm:p-5">
                    <FormField label={`${t('form.wizard.field.country')} *`} htmlFor="country">
                      <Input
                        id="country"
                        value={draft.country ?? ''}
                        onChange={(e) => handleCountryChange(e.target.value)}
                        placeholder={t('form.wizard.placeholder.country')}
                      />
                    </FormField>
                    <FormField
                      label={t('form.wizard.field.city')}
                      htmlFor="city"
                      hint={optionalHint}
                    >
                      <Input
                        id="city"
                        value={draft.city ?? ''}
                        onChange={(e) => patchField('city', e.target.value)}
                        placeholder={t('form.wizard.placeholder.city')}
                      />
                    </FormField>
                    <FormField label={t('form.wizard.field.weekStart')} htmlFor="first_day_of_week">
                      <select
                        id="first_day_of_week"
                        value={draft.first_day_of_week ?? (['saudi arabia', 'bahrain', 'qatar'].includes((draft.country ?? '').trim().toLowerCase()) ? 0 : 1)}
                        onChange={(e) => patchField('first_day_of_week', Number(e.target.value) as 0 | 1)}
                        className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value={0}>{t('form.wizard.weekStart.sunday')}</option>
                        <option value={1}>{t('form.wizard.weekStart.monday')}</option>
                      </select>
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
                  <div className="grid gap-4 rounded-2xl border border-border/60 bg-muted/15 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
                    <FormField
                      label={t('form.wizard.social.instagram')}
                      htmlFor="instagram_handle"
                      hint={optionalHint}
                    >
                      <Input
                        id="instagram_handle"
                        value={draft.instagram_handle ?? ''}
                        onChange={(e) => patchField('instagram_handle', e.target.value)}
                        placeholder={t('form.wizard.placeholder.instagram')}
                        dir="ltr"
                      />
                    </FormField>
                    <FormField
                      label={t('form.wizard.social.facebook')}
                      htmlFor="facebook_page"
                      hint={optionalHint}
                    >
                      <Input
                        id="facebook_page"
                        value={draft.facebook_page ?? ''}
                        onChange={(e) => patchField('facebook_page', e.target.value)}
                        placeholder={t('form.wizard.placeholder.facebook')}
                        dir="ltr"
                      />
                    </FormField>
                    <FormField
                      label={t('form.wizard.social.tiktok')}
                      htmlFor="tiktok_handle"
                      hint={optionalHint}
                      className="sm:col-span-2 lg:col-span-1"
                    >
                      <Input
                        id="tiktok_handle"
                        value={draft.tiktok_handle ?? ''}
                        onChange={(e) => patchField('tiktok_handle', e.target.value)}
                        placeholder={t('form.wizard.placeholder.instagram')}
                        dir="ltr"
                      />
                    </FormField>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="grid gap-5">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <SelectField
                      label={`${t('form.wizard.field.primaryLanguage')} *`}
                      id="primary_language"
                      value={draft.primary_language ?? 'ar'}
                      onChange={(value) =>
                        patchField('primary_language', value as BusinessProfile['primary_language'])
                      }
                      options={WIZARD_LANGUAGES.map((o) => [o.value, t(o.key)])}
                    />
                    <SelectField
                      label={t('form.wizard.field.arabicDialect')}
                      id="arabic_dialect"
                      value={draft.arabic_dialect ?? 'maghrebi'}
                      onChange={(value) => patchField('arabic_dialect', value)}
                      options={WIZARD_DIALECTS.map((o) => [o.value, t(o.key)])}
                      hint={optionalHint}
                    />
                    <SelectField
                      label={t('form.wizard.field.brandTone')}
                      id="brand_tone"
                      value={draft.brand_tone ?? 'friendly'}
                      onChange={(value) => patchField('brand_tone', value)}
                      options={WIZARD_BRAND_TONES.map((o) => [o.value, t(o.key)])}
                      hint={optionalHint}
                    />
                  </div>

                  <FormField
                    label={t('form.wizard.field.targetCustomers')}
                    htmlFor="target_customers"
                    hint={`${optionalHint} · ${t('form.wizard.hint.aiContextLimit', { limit: String(AI_CONTEXT_FIELD_LIMITS.profile.target_customers) })}`}
                  >
                    <Textarea
                      id="target_customers"
                      value={draft.target_customers ?? ''}
                      onChange={(e) => patchField('target_customers', e.target.value)}
                      maxLength={AI_CONTEXT_FIELD_LIMITS.profile.target_customers}
                      placeholder={t('form.wizard.placeholder.targetCustomers')}
                      className="min-h-24"
                    />
                  </FormField>

                  <FormField
                    label={`${t('form.wizard.field.businessDescription')} *`}
                    htmlFor="business_description"
                    hint={t('form.wizard.hint.aiContextLimit', { limit: String(AI_CONTEXT_FIELD_LIMITS.profile.business_description) })}
                  >
                    <Textarea
                      id="business_description"
                      value={draft.business_description ?? ''}
                      onChange={(e) => patchField('business_description', e.target.value)}
                      maxLength={AI_CONTEXT_FIELD_LIMITS.profile.business_description}
                      placeholder={t('form.wizard.placeholder.businessDescription')}
                      className="min-h-32"
                    />
                  </FormField>

                  <div className="grid gap-4 rounded-xl border border-border/50 bg-muted/10 p-4 sm:grid-cols-2">
                    <SelectField
                      label={t('form.wizard.field.currency')}
                      id="currency"
                      value={draft.currency ?? ''}
                      onChange={(value) => patchField('currency', value || null)}
                      options={WIZARD_CURRENCY_CODES.map((code) => [
                        code,
                        t(wizardCurrencyKey(code)),
                      ])}
                      placeholder={t('form.wizard.placeholder.selectCurrency')}
                      allowEmpty
                      hint={optionalHint}
                    />
                    <SelectField
                      label={t('form.wizard.field.priceRange')}
                      id="price_range"
                      value={draft.price_range ?? ''}
                      onChange={(value) =>
                        patchField('price_range', (value || null) as BusinessProfile['price_range'])
                      }
                      options={WIZARD_PRICE_RANGES.map((o) => [o.value, t(o.key)])}
                      placeholder={t('form.wizard.placeholder.selectRange')}
                      allowEmpty
                      hint={optionalHint}
                    />
                  </div>

                  <FormField
                    label={t('form.wizard.field.avoidMentioning')}
                    htmlFor="avoid_mentioning"
                    hint={`${t('form.wizard.hint.avoidMentioning')} · ${t('form.wizard.hint.aiContextLimit', { limit: String(AI_CONTEXT_FIELD_LIMITS.profile.avoid_mentioning) })}`}
                  >
                    <Input
                      id="avoid_mentioning"
                      value={draft.avoid_mentioning ?? ''}
                      onChange={(e) => patchField('avoid_mentioning', e.target.value)}
                      maxLength={AI_CONTEXT_FIELD_LIMITS.profile.avoid_mentioning}
                      placeholder={t('form.wizard.placeholder.avoidMentioning')}
                    />
                  </FormField>
                </div>
              )}

              {currentStep === 3 && (
                <div className="grid gap-5">
                  <p className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
                    {t('form.wizard.wrapUp.optional')}
                  </p>

                  <SelectField
                    label={t('form.wizard.field.postingFrequency')}
                    id="posting_frequency"
                    value={draft.posting_frequency ?? ''}
                    onChange={(value) =>
                      patchField(
                        'posting_frequency',
                        (value || null) as BusinessProfile['posting_frequency'],
                      )
                    }
                    options={WIZARD_POSTING_FREQUENCIES.map((o) => [o.value, t(o.key)])}
                    placeholder={t('form.wizard.placeholder.selectFrequency')}
                    allowEmpty
                    hint={optionalHint}
                  />

                  <FormField
                    label={t('form.wizard.field.operatingHours')}
                    htmlFor="operating_hours"
                    hint={`${t('form.wizard.hint.operatingHours')} · ${t('form.wizard.hint.aiContextLimit', { limit: String(AI_CONTEXT_FIELD_LIMITS.profile.operating_hours) })}`}
                  >
                    <Input
                      id="operating_hours"
                      value={draft.operating_hours ?? ''}
                      onChange={(e) => patchField('operating_hours', e.target.value)}
                      maxLength={AI_CONTEXT_FIELD_LIMITS.profile.operating_hours}
                      placeholder={t('form.wizard.placeholder.operatingHours')}
                    />
                  </FormField>

                  <FormField label={t('form.wizard.field.messageRetention')} htmlFor="customer_message_retention_days" hint={t('form.wizard.hint.messageRetention')}>
                    <Select value={String(draft.customer_message_retention_days ?? 30)} onValueChange={(value) => patchField('customer_message_retention_days', Number(value))}>
                      <SelectTrigger id="customer_message_retention_days"><SelectValue /></SelectTrigger>
                      <SelectContent>{[7, 30, 90, 180, 365].map((days) => <SelectItem key={days} value={String(days)}>{t('form.wizard.option.retentionDays', { days: String(days) })}</SelectItem>)}</SelectContent>
                    </Select>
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

      <div className="sticky bottom-4 z-10 rounded-2xl border border-border/70 bg-background/95 p-4 shadow-xl shadow-foreground/5 backdrop-blur-xl sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-h-5 text-sm">
            {!stepValidation.canProceed && validationMessage && (
              <p className="text-destructive">{validationMessage}</p>
            )}
            {state.status === 'error' && formMessage && (
              <p className="text-destructive">{formMessage}</p>
            )}
            {state.status === 'success' && formMessage && !celebrating && (
              <p className="text-emerald-700 dark:text-emerald-300">{formMessage}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 rtl:flex-row-reverse">
            <Button
              type="button"
              variant="outline"
              disabled={currentStep === 0 || isPending}
              onClick={handleBack}
              className="h-11 rounded-xl px-5"
            >
              {t('form.common.back')}
            </Button>

            {!isLastStep ? (
              <Button
                type="button"
                disabled={!stepValidation.canProceed || isPending}
                onClick={handleNext}
                className="h-11 gap-2 rounded-xl px-5 shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30"
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {t('form.common.saving')}
                  </>
                ) : (
                  t('form.common.next')
                )}
              </Button>
            ) : (
              <Button
                type="button"
                disabled={!profileComplete || isPending}
                onClick={handleComplete}
                className="h-11 gap-2 rounded-xl px-5 shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30"
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {t('form.common.saving')}
                  </>
                ) : (
                  t('form.wizard.completeSetup')
                )}
              </Button>
            )}
          </div>
        </div>

        {isLastStep && !profileComplete && (
          <p className="mt-2 text-xs text-muted-foreground">{t('form.wizard.finishRequired')}</p>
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
              <h2 className="font-heading text-xl font-bold text-foreground">
                {t('form.wizard.profileComplete')}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">{t('form.wizard.unlocked')}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t('form.wizard.redirecting')}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function resolveStepValidationMessage(
  validation: StepValidation,
  t: (key: TranslationKey, params?: Record<string, string>) => string,
): string | null {
  if (validation.whatsappCode) {
    return (
      resolveWhatsAppMessage(validation.whatsappCode, validation.whatsappParams, t) ??
      t('form.wizard.validation.invalidWhatsApp')
    )
  }
  if (validation.reasonKey && validation.missingFields?.length) {
    const fields = validation.missingFields
      .map((field) => t(WIZARD_FIELD_KEYS[field]))
      .join(', ')
    return t(validation.reasonKey, { fields })
  }
  if (validation.reasonKey) return t(validation.reasonKey)
  return null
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
      <Label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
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
  const { t } = useApp()

  return (
    <FormField label={label} htmlFor={id} hint={hint}>
      <Select
        value={value || null}
        onValueChange={(nextValue) => onChange(nextValue === '__clear' ? '' : nextValue ?? '')}
      >
        <SelectTrigger id={id} className="h-11 w-full rounded-xl border-border/80 bg-background/70 px-3.5">
          <SelectValue placeholder={placeholder ?? t('form.common.select')} />
        </SelectTrigger>
        <SelectContent className="rounded-xl border border-border/80 p-1.5 shadow-xl">
          {allowEmpty && (
            <SelectItem value="__clear" className="rounded-lg">
              {placeholder ?? t('form.common.select')}
            </SelectItem>
          )}
          {options.map(([optionValue, optionLabel]) => (
            <SelectItem key={optionValue} value={optionValue} className="rounded-lg">
              {optionLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  )
}
