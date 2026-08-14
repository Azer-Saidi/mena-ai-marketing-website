import type { TranslationKey } from '@/lib/i18n'
import type { BusinessProfile } from '@/lib/business-profile/types'
import { validateWhatsAppNumber } from '@/lib/phone/whatsapp-number'
import { WIZARD_FIELD_KEYS, type WizardFieldId } from '@/lib/wizard-options'

export const REQUIRED_PROFILE_FIELDS = [
  'business_name',
  'industry',
  'country',
  'whatsapp_number',
  'primary_language',
  'business_description',
] as const satisfies readonly (keyof BusinessProfile)[]

export type RequiredProfileField = (typeof REQUIRED_PROFILE_FIELDS)[number]

export const WIZARD_STEPS = [
  { id: 'identity' as const },
  { id: 'contact' as const },
  { id: 'voice' as const },
  { id: 'wrap-up' as const },
] as const

export type WizardStepId = (typeof WIZARD_STEPS)[number]['id']

function hasText(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

export type StepValidation = {
  canProceed: boolean
  reasonKey: TranslationKey | null
  missingFields?: WizardFieldId[]
  whatsappCode?: ReturnType<typeof validateWhatsAppNumber>['code']
  whatsappParams?: Record<string, string>
}

export function isBusinessProfileComplete(profile: Partial<BusinessProfile> | null | undefined): boolean {
  if (!profile) return false

  for (const field of REQUIRED_PROFILE_FIELDS) {
    if (!hasText(profile[field])) return false
  }

  const whatsappValidation = validateWhatsAppNumber(profile.whatsapp_number, profile.country)
  return whatsappValidation.valid
}

export function getMissingRequiredFields(
  profile: Partial<BusinessProfile> | null | undefined,
): RequiredProfileField[] {
  if (!profile) return [...REQUIRED_PROFILE_FIELDS]

  const missing: RequiredProfileField[] = []
  for (const field of REQUIRED_PROFILE_FIELDS) {
    if (!hasText(profile[field])) missing.push(field)
  }

  if (hasText(profile.whatsapp_number)) {
    const whatsappValidation = validateWhatsAppNumber(profile.whatsapp_number, profile.country)
    if (!whatsappValidation.valid && !missing.includes('whatsapp_number')) {
      missing.push('whatsapp_number')
    }
  }

  return missing
}

export function getInitialWizardStep(profile: Partial<BusinessProfile> | null | undefined): number {
  if (isBusinessProfileComplete(profile)) {
    return 0
  }

  if (!hasText(profile?.business_name) || !hasText(profile?.industry) || !hasText(profile?.country)) {
    return 0
  }
  if (!hasText(profile?.whatsapp_number)) {
    return 1
  }
  if (!hasText(profile?.primary_language) || !hasText(profile?.business_description)) {
    return 2
  }
  return 3
}

export function validateWizardStep(stepIndex: number, profile: Partial<BusinessProfile>): StepValidation {
  switch (stepIndex) {
    case 0: {
      const missing: WizardFieldId[] = []
      if (!hasText(profile.business_name)) missing.push('business_name')
      if (!hasText(profile.industry)) missing.push('industry')
      if (!hasText(profile.country)) missing.push('country')
      if (missing.length === 0) return { canProceed: true, reasonKey: null }
      return {
        canProceed: false,
        reasonKey: 'form.wizard.validation.missingFields',
        missingFields: missing,
      }
    }
    case 1: {
      if (!hasText(profile.whatsapp_number)) {
        return { canProceed: false, reasonKey: 'form.wizard.validation.missingWhatsApp' }
      }
      const whatsappValidation = validateWhatsAppNumber(profile.whatsapp_number, profile.country)
      if (!whatsappValidation.valid) {
        return {
          canProceed: false,
          reasonKey: whatsappValidation.code
            ? null
            : 'form.wizard.validation.invalidWhatsApp',
          whatsappCode: whatsappValidation.code,
          whatsappParams: whatsappValidation.params,
        }
      }
      return { canProceed: true, reasonKey: null }
    }
    case 2: {
      const missing: WizardFieldId[] = []
      if (!hasText(profile.primary_language)) missing.push('primary_language')
      if (!hasText(profile.business_description)) missing.push('business_description')
      if (missing.length === 0) return { canProceed: true, reasonKey: null }
      return {
        canProceed: false,
        reasonKey: 'form.wizard.validation.missingVoice',
        missingFields: missing,
      }
    }
    default:
      return { canProceed: true, reasonKey: null }
  }
}

export function isWizardStepComplete(stepIndex: number, profile: Partial<BusinessProfile>): boolean {
  return validateWizardStep(stepIndex, profile).canProceed
}

export { WIZARD_FIELD_KEYS }
