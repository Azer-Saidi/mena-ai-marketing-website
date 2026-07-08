'use client'

import { useEffect, useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  formatCountryOptionLabel,
  findMenaCountryByCode,
  findMenaCountryByName,
  MENA_COUNTRIES,
} from '@/lib/mena-countries'
import {
  formatWhatsAppE164,
  parseWhatsAppNumber,
  stripLocalDigits,
  validateWhatsAppLocalNumber,
} from '@/lib/phone/whatsapp-number'
import { cn } from '@/lib/utils'

type WhatsAppPhoneInputProps = {
  id?: string
  value: string | null
  countryHint?: string | null
  hint?: string
  onChange: (value: string | null) => void
  registerFieldNames?: boolean
}

export function WhatsAppPhoneInput({
  id = 'whatsapp_number',
  value,
  countryHint,
  hint = 'Primary channel for Reply Bot context.',
  onChange,
  registerFieldNames = true,
}: WhatsAppPhoneInputProps) {
  const initialParsed = parseWhatsAppNumber(value, countryHint)
  const [countryCode, setCountryCode] = useState<string | null>(initialParsed.countryCode)
  const [localNumber, setLocalNumber] = useState(initialParsed.localNumber)
  const [error, setError] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    const parsed = parseWhatsAppNumber(value, countryHint)
    setCountryCode(parsed.countryCode)
    setLocalNumber(parsed.localNumber)
  }, [value, countryHint])

  useEffect(() => {
    if (countryCode || !countryHint) return
    const matched = findMenaCountryByName(countryHint)
    if (matched) {
      setCountryCode(matched.code)
    }
  }, [countryHint, countryCode])

  function emitValue(nextCountryCode: string | null, nextLocalNumber: string, markTouched = true) {
    if (markTouched) setTouched(true)

    const digits = stripLocalDigits(nextLocalNumber)
    const country = findMenaCountryByCode(nextCountryCode)
    const validation = validateWhatsAppLocalNumber(country, digits)

    if (!digits) {
      setError(null)
      onChange(null)
      return
    }

    if (!validation.valid || !country) {
      setError(validation.message)
      onChange(null)
      return
    }

    setError(null)
    onChange(formatWhatsAppE164(country.dialCode, digits))
  }

  function handleCountryChange(nextCountryCode: string) {
    const normalizedCode = nextCountryCode || null
    setCountryCode(normalizedCode)
    emitValue(normalizedCode, localNumber)
  }

  function handleLocalNumberChange(nextValue: string) {
    const digits = stripLocalDigits(nextValue)
    setLocalNumber(digits)
    emitValue(countryCode, digits)
  }

  const e164Value = useMemo(() => {
    if (!countryCode || !localNumber) return ''
    const country = findMenaCountryByCode(countryCode)
    const validation = validateWhatsAppLocalNumber(country, localNumber)
    if (!validation.valid || !country) return ''
    return formatWhatsAppE164(country.dialCode, localNumber)
  }, [countryCode, localNumber])

  return (
    <div className="grid gap-2">
      <Label htmlFor={`${id}-local`} className="text-sm font-medium text-foreground">
        WhatsApp number
      </Label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}

      <div
        className={cn(
          'flex flex-col gap-2 sm:flex-row sm:items-start rtl:sm:flex-row-reverse',
          'dir-ltr',
        )}
        dir="ltr"
      >
        <div className="w-full sm:w-[min(100%,280px)] sm:shrink-0">
          <Label htmlFor={`${id}-country`} className="sr-only">
            Country code
          </Label>
          <select
            id={`${id}-country`}
            {...(registerFieldNames ? { name: 'whatsapp_country_code' } : {})}
            value={countryCode ?? ''}
            onChange={(e) => handleCountryChange(e.target.value)}
            onBlur={() => setTouched(true)}
            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-all focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 hover:border-border/80 dark:bg-input/30"
          >
            <option value="">Select country code</option>
            {MENA_COUNTRIES.map((country) => (
              <option key={country.code} value={country.code}>
                {formatCountryOptionLabel(country)}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0 flex-1">
          <Label htmlFor={`${id}-local`} className="sr-only">
            Local WhatsApp number
          </Label>
          <Input
            id={`${id}-local`}
            {...(registerFieldNames ? { name: 'whatsapp_local_number' } : {})}
            inputMode="numeric"
            autoComplete="tel-national"
            value={localNumber}
            onChange={(e) => handleLocalNumberChange(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="Local number without country code"
            className="transition-shadow focus-visible:shadow-sm focus-visible:shadow-primary/10"
          />
        </div>
      </div>

      {registerFieldNames && <input type="hidden" name="whatsapp_number" value={e164Value} />}

      {touched && error && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
