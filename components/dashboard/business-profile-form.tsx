'use client'

import { useActionState, useEffect, useMemo, useRef, useState } from 'react'
import {
  Building2,
  CheckCircle2,
  Clock3,
  ImagePlus,
  Loader2,
  Megaphone,
  Package,
  Share2,
  Sparkles,
} from 'lucide-react'
import { saveBusinessProfile } from '@/app/dashboard/profile/actions'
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
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import {
  BRAND_TONE_OPTIONS,
  CURRENCIES,
  DIALECT_OPTIONS,
  formatLastSynced,
  getOverallCompletion,
  getSectionCompletion,
  LANGUAGE_OPTIONS,
  POSTING_FREQUENCY_OPTIONS,
  PRICE_RANGE_OPTIONS,
  PROFILE_SECTIONS,
  suggestCurrencyForCountry,
  type ProfileSectionDefinition,
} from '@/lib/business-profile/constants'
import type { BusinessProfile, BusinessProfileFormState } from '@/lib/business-profile/types'
import { cn } from '@/lib/utils'

const initialFormState: BusinessProfileFormState = { status: 'idle', message: null }

const sectionIcons = {
  identity: Building2,
  contact: Share2,
  voice: Megaphone,
  inventory: Package,
} as const

type BusinessProfileFormProps = {
  profile: BusinessProfile | null
}

export function BusinessProfileForm({ profile }: BusinessProfileFormProps) {
  const [draft, setDraft] = useState<Partial<BusinessProfile>>(profile ?? {})
  const [logoPreview, setLogoPreview] = useState<string | null>(profile?.logo_url ?? null)
  const [showSaved, setShowSaved] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [state, formAction, isPending] = useActionState(saveBusinessProfile, initialFormState)

  const overall = useMemo(() => getOverallCompletion(draft), [draft])

  useEffect(() => {
    if (state.status === 'success') {
      setShowSaved(true)
      const timer = window.setTimeout(() => setShowSaved(false), 4000)
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [state.status, state.message])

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
    const previewUrl = URL.createObjectURL(file)
    setLogoPreview(previewUrl)
  }

  return (
    <form action={formAction} encType="multipart/form-data" className="grid gap-6">
      <input type="hidden" name="logo_url" value={draft.logo_url ?? ''} />

      <Card className="rounded-2xl border-primary/20 bg-linear-to-br from-primary/10 via-primary/5 to-transparent shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-primary" />
            Profile completion
          </CardTitle>
          <CardDescription>
            The more context you add, the sharper your AI posts and replies become.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Progress value={overall.total > 0 ? Math.round((overall.completed / overall.total) * 100) : 0}>
            <ProgressLabel className="text-sm font-medium text-foreground">
              {overall.completed} of {overall.total} fields completed
            </ProgressLabel>
            <ProgressValue>
              {(_formattedValue, value) =>
                `${value ?? Math.round((overall.completed / Math.max(overall.total, 1)) * 100)}%`
              }
            </ProgressValue>
          </Progress>
        </CardContent>
      </Card>

      {PROFILE_SECTIONS.map((section) => (
        <ProfileSection
          key={section.id}
          section={section}
          draft={draft}
          logoPreview={section.id === 'identity' ? logoPreview : null}
          fileInputRef={section.id === 'identity' ? fileInputRef : undefined}
          onCountryChange={handleCountryChange}
          onFieldChange={patchField}
          onLogoChange={handleLogoChange}
          onLogoRemove={() => {
            setLogoPreview(null)
            patchField('logo_url', null)
            if (fileInputRef.current) fileInputRef.current.value = ''
          }}
        />
      ))}

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-card/95 p-4 shadow-lg backdrop-blur-md">
        <Button
          type="submit"
          disabled={isPending}
          className="gap-2 shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30"
        >
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Saving…
            </>
          ) : (
            'Save profile'
          )}
        </Button>

        {showSaved && state.status === 'success' && (
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-sm font-medium text-emerald-700 animate-in fade-in slide-in-from-left-2 dark:text-emerald-300">
            <CheckCircle2 className="size-4" />
            {state.message}
          </span>
        )}

        {state.status === 'error' && state.message && (
          <span className="text-sm text-destructive">{state.message}</span>
        )}
      </div>
    </form>
  )
}

type ProfileSectionProps = {
  section: ProfileSectionDefinition
  draft: Partial<BusinessProfile>
  logoPreview: string | null
  fileInputRef?: React.RefObject<HTMLInputElement | null>
  onCountryChange: (value: string) => void
  onFieldChange: <K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) => void
  onLogoChange: (event: React.ChangeEvent<HTMLInputElement>) => void
  onLogoRemove: () => void
}

function ProfileSection({
  section,
  draft,
  logoPreview,
  fileInputRef,
  onCountryChange,
  onFieldChange,
  onLogoChange,
  onLogoRemove,
}: ProfileSectionProps) {
  const Icon = sectionIcons[section.id]
  const sectionProgress = getSectionCompletion(draft, section)
  const isSectionComplete = sectionProgress.completed === sectionProgress.total

  return (
    <Card className="overflow-hidden rounded-2xl border-border/50 shadow-sm transition-all duration-300 hover:border-border hover:shadow-md">
      <CardHeader className="border-b border-border/40 bg-muted/20">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary">
              <Icon className="size-5" />
            </div>
            <div>
              <CardTitle className="text-lg">{section.title}</CardTitle>
              <CardDescription className="mt-1">{section.description}</CardDescription>
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              'shrink-0',
              isSectionComplete
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-primary/20 bg-primary/5 text-primary',
            )}
          >
            {sectionProgress.completed}/{sectionProgress.total}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="grid gap-6 pt-6">
        {section.id === 'identity' && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Business name" htmlFor="business_name">
                <Input
                  id="business_name"
                  name="business_name"
                  value={draft.business_name ?? ''}
                  onChange={(e) => onFieldChange('business_name', e.target.value)}
                  placeholder="Layla Beauty Salon"
                  className="transition-shadow focus-visible:shadow-sm focus-visible:shadow-primary/10"
                />
              </FormField>
              <FormField label="Industry" htmlFor="industry">
                <Input
                  id="industry"
                  name="industry"
                  value={draft.industry ?? ''}
                  onChange={(e) => onFieldChange('industry', e.target.value)}
                  placeholder="Beauty salon, restaurant, retail…"
                  className="transition-shadow focus-visible:shadow-sm focus-visible:shadow-primary/10"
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
                  <p className="font-medium text-foreground">Logo or photo</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Upload your brand mark so future visuals stay on-brand. JPEG, PNG, WebP, or GIF up to 5 MB.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef?.current?.click()}
                    >
                      Choose image
                    </Button>
                    {logoPreview && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onLogoRemove}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    name="logo"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={onLogoChange}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 rounded-xl border border-border/50 bg-muted/10 p-4 sm:grid-cols-2">
              <FormField label="Country" htmlFor="country">
                <Input
                  id="country"
                  name="country"
                  value={draft.country ?? ''}
                  onChange={(e) => onCountryChange(e.target.value)}
                  placeholder="Tunisia"
                />
              </FormField>
              <FormField label="City" htmlFor="city">
                <Input
                  id="city"
                  name="city"
                  value={draft.city ?? ''}
                  onChange={(e) => onFieldChange('city', e.target.value)}
                  placeholder="Tunis"
                />
              </FormField>
            </div>
          </>
        )}

        {section.id === 'contact' && (
          <div className="grid gap-5">
            <FormField label="WhatsApp number" htmlFor="whatsapp_number" hint="Primary channel for Reply Bot context.">
              <Input
                id="whatsapp_number"
                name="whatsapp_number"
                value={draft.whatsapp_number ?? ''}
                onChange={(e) => onFieldChange('whatsapp_number', e.target.value)}
                placeholder="+216…"
                dir="ltr"
              />
            </FormField>
            <div className="grid gap-4 rounded-xl border border-border/50 bg-muted/10 p-4 sm:grid-cols-2">
              <FormField label="Instagram handle" htmlFor="instagram_handle">
                <Input
                  id="instagram_handle"
                  name="instagram_handle"
                  value={draft.instagram_handle ?? ''}
                  onChange={(e) => onFieldChange('instagram_handle', e.target.value)}
                  placeholder="@yourbusiness"
                />
              </FormField>
              <FormField label="Facebook page" htmlFor="facebook_page">
                <Input
                  id="facebook_page"
                  name="facebook_page"
                  value={draft.facebook_page ?? ''}
                  onChange={(e) => onFieldChange('facebook_page', e.target.value)}
                  placeholder="facebook.com/yourpage"
                />
              </FormField>
              <FormField label="TikTok handle" htmlFor="tiktok_handle" className="sm:col-span-2">
                <Input
                  id="tiktok_handle"
                  name="tiktok_handle"
                  value={draft.tiktok_handle ?? ''}
                  onChange={(e) => onFieldChange('tiktok_handle', e.target.value)}
                  placeholder="@yourbusiness"
                />
              </FormField>
            </div>
          </div>
        )}

        {section.id === 'voice' && (
          <div className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Primary language"
                name="primary_language"
                value={draft.primary_language ?? 'ar'}
                onChange={(value) => onFieldChange('primary_language', value as BusinessProfile['primary_language'])}
                options={LANGUAGE_OPTIONS}
              />
              <SelectField
                label="Arabic dialect"
                name="arabic_dialect"
                value={draft.arabic_dialect ?? 'maghrebi'}
                onChange={(value) => onFieldChange('arabic_dialect', value)}
                options={DIALECT_OPTIONS}
              />
              <SelectField
                label="Brand tone"
                name="brand_tone"
                value={draft.brand_tone ?? 'friendly'}
                onChange={(value) => onFieldChange('brand_tone', value)}
                options={BRAND_TONE_OPTIONS}
              />
              <SelectField
                label="Posting frequency"
                name="posting_frequency"
                value={draft.posting_frequency ?? ''}
                onChange={(value) =>
                  onFieldChange(
                    'posting_frequency',
                    (value || null) as BusinessProfile['posting_frequency'],
                  )
                }
                options={POSTING_FREQUENCY_OPTIONS}
                placeholder="Select frequency"
                allowEmpty
              />
            </div>

            <FormField label="Target customers" htmlFor="target_customers">
              <Textarea
                id="target_customers"
                name="target_customers"
                value={draft.target_customers ?? ''}
                onChange={(e) => onFieldChange('target_customers', e.target.value)}
                placeholder="Busy professionals, young parents, local shoppers, tourists…"
                className="min-h-24"
              />
            </FormField>

            <div className="grid gap-4 rounded-xl border border-border/50 bg-muted/10 p-4 sm:grid-cols-2">
              <SelectField
                label="Currency"
                name="currency"
                value={draft.currency ?? ''}
                onChange={(value) => onFieldChange('currency', value || null)}
                options={CURRENCIES}
                placeholder="Select currency"
                hint="Defaults from your country when possible."
                allowEmpty
              />
              <SelectField
                label="Price positioning"
                name="price_range"
                value={draft.price_range ?? ''}
                onChange={(value) =>
                  onFieldChange('price_range', (value || null) as BusinessProfile['price_range'])
                }
                options={PRICE_RANGE_OPTIONS}
                placeholder="Select range"
                allowEmpty
              />
            </div>

            <FormField
              label="Operating hours"
              htmlFor="operating_hours"
              hint="Helps Reply Bot adjust tone outside business hours."
            >
              <Input
                id="operating_hours"
                name="operating_hours"
                value={draft.operating_hours ?? ''}
                onChange={(e) => onFieldChange('operating_hours', e.target.value)}
                placeholder="Sat–Thu 9am–7pm, Fri closed"
              />
            </FormField>

            <FormField
              label="Avoid mentioning"
              htmlFor="avoid_mentioning"
              hint="Competitor names, banned words, or sensitive topics."
            >
              <Input
                id="avoid_mentioning"
                name="avoid_mentioning"
                value={draft.avoid_mentioning ?? ''}
                onChange={(e) => onFieldChange('avoid_mentioning', e.target.value)}
                placeholder="Competitor X, discount guarantees, political topics…"
              />
            </FormField>
          </div>
        )}

        {section.id === 'inventory' && (
          <div className="grid gap-5">
            <FormField label="Business description" htmlFor="business_description">
              <Textarea
                id="business_description"
                name="business_description"
                value={draft.business_description ?? ''}
                onChange={(e) => onFieldChange('business_description', e.target.value)}
                placeholder="What you sell, what makes you different, and what customers should remember."
                className="min-h-32"
              />
            </FormField>

            <div className="rounded-xl border border-border/50 bg-muted/10 p-4">
              <FormField
                label="Google Sheet product/inventory link"
                htmlFor="sheet_url"
                hint="Share your sheet with view access, then paste the link here."
              >
                <Input
                  id="sheet_url"
                  name="sheet_url"
                  value={draft.sheet_url ?? ''}
                  onChange={(e) => onFieldChange('sheet_url', e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/…"
                  dir="ltr"
                />
              </FormField>
              <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2 text-xs text-muted-foreground">
                <Clock3 className="size-3.5 text-primary" />
                Last synced: {formatLastSynced(draft.last_synced_at)}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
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
  name,
  value,
  onChange,
  options,
  placeholder,
  hint,
  allowEmpty = false,
}: {
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  options: readonly (readonly [string, string])[]
  placeholder?: string
  hint?: string
  allowEmpty?: boolean
}) {
  return (
    <FormField label={label} htmlFor={name} hint={hint}>
      <select
        id={name}
        name={name}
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
