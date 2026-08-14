import type { Lang } from '@/lib/i18n'

const LOCALE_BY_LANG: Record<Lang, string> = {
  en: 'en-US',
  fr: 'fr-FR',
  ar: 'ar-TN',
}

export function localeForLang(lang: Lang): string {
  return LOCALE_BY_LANG[lang]
}

export function formatDate(
  value: Date | string,
  lang: Lang,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(localeForLang(lang), options)
}

export function formatDateTime(
  value: Date | string,
  lang: Lang,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' },
): string {
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(localeForLang(lang), options)
}

export function formatNumber(value: number, lang: Lang, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(localeForLang(lang), options).format(value)
}

export function formatCurrency(
  value: number,
  lang: Lang,
  currency: string,
  options?: Omit<Intl.NumberFormatOptions, 'style' | 'currency'>,
): string {
  return new Intl.NumberFormat(localeForLang(lang), {
    style: 'currency',
    currency,
    ...options,
  }).format(value)
}
