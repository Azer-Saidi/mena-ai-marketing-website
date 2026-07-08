import type { BusinessProfile } from '@/lib/business-profile/types'
import { validateWhatsAppNumber } from '@/lib/phone/whatsapp-number'

export const REQUIRED_PROFILE_FIELDS = [
  'business_name',
  'industry',
  'country',
  'whatsapp_number',
  'primary_language',
  'business_description',
] as const satisfies readonly (keyof BusinessProfile)[]

export type RequiredProfileField = (typeof REQUIRED_PROFILE_FIELDS)[number]

export const REQUIRED_FIELD_LABELS: Record<RequiredProfileField, string> = {
  business_name: 'Business name',
  industry: 'Industry',
  country: 'Country',
  whatsapp_number: 'WhatsApp number',
  primary_language: 'Primary language',
  business_description: 'Business description',
}

export const WIZARD_STEPS = [
  {
    id: 'identity',
    label: 'Identity',
    description: 'Who you are and where customers find you.',
  },
  {
    id: 'contact',
    label: 'Contact',
    description: 'How customers reach you and where you publish.',
  },
  {
    id: 'voice',
    label: 'Voice',
    description: 'Language, tone, and positioning for AI content.',
  },
  {
    id: 'wrap-up',
    label: 'Wrap-up',
    description: 'Optional extras for scheduling and inventory.',
  },
] as const

export type WizardStepId = (typeof WIZARD_STEPS)[number]['id']

function hasText(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0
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

type StepValidation = {
  canProceed: boolean
  reason: string | null
}

export function validateWizardStep(
  stepIndex: number,
  profile: Partial<BusinessProfile>,
): StepValidation {
  switch (stepIndex) {
    case 0: {
      const missing: string[] = []
      if (!hasText(profile.business_name)) missing.push('business name')
      if (!hasText(profile.industry)) missing.push('industry')
      if (!hasText(profile.country)) missing.push('country')
      if (missing.length === 0) return { canProceed: true, reason: null }
      return {
        canProceed: false,
        reason: `Add your ${missing.join(', ')} to continue.`,
      }
    }
    case 1: {
      if (!hasText(profile.whatsapp_number)) {
        return { canProceed: false, reason: 'Add your WhatsApp number to continue.' }
      }
      const whatsappValidation = validateWhatsAppNumber(profile.whatsapp_number, profile.country)
      if (!whatsappValidation.valid) {
        return {
          canProceed: false,
          reason: whatsappValidation.message ?? 'Enter a valid WhatsApp number to continue.',
        }
      }
      return { canProceed: true, reason: null }
    }
    case 2: {
      const missing: string[] = []
      if (!hasText(profile.primary_language)) missing.push('primary language')
      if (!hasText(profile.business_description)) missing.push('business description')
      if (missing.length === 0) return { canProceed: true, reason: null }
      return {
        canProceed: false,
        reason: `Add your ${missing.join(' and ')} to continue.`,
      }
    }
    default:
      return { canProceed: true, reason: null }
  }
}

export function isWizardStepComplete(stepIndex: number, profile: Partial<BusinessProfile>): boolean {
  return validateWizardStep(stepIndex, profile).canProceed
}
