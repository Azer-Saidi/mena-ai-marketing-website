export type MenaCountry = {
  name: string
  code: string
  dialCode: string
  flag: string
  localDigitsMin: number
  localDigitsMax: number
}

export const MENA_COUNTRIES: MenaCountry[] = [
  { name: 'Tunisia', code: 'TN', dialCode: '+216', flag: '🇹🇳', localDigitsMin: 8, localDigitsMax: 8 },
  { name: 'Morocco', code: 'MA', dialCode: '+212', flag: '🇲🇦', localDigitsMin: 9, localDigitsMax: 9 },
  { name: 'Algeria', code: 'DZ', dialCode: '+213', flag: '🇩🇿', localDigitsMin: 9, localDigitsMax: 9 },
  { name: 'Libya', code: 'LY', dialCode: '+218', flag: '🇱🇾', localDigitsMin: 9, localDigitsMax: 10 },
  { name: 'Egypt', code: 'EG', dialCode: '+20', flag: '🇪🇬', localDigitsMin: 10, localDigitsMax: 10 },
  { name: 'Saudi Arabia', code: 'SA', dialCode: '+966', flag: '🇸🇦', localDigitsMin: 9, localDigitsMax: 9 },
  { name: 'United Arab Emirates', code: 'AE', dialCode: '+971', flag: '🇦🇪', localDigitsMin: 9, localDigitsMax: 9 },
  { name: 'Qatar', code: 'QA', dialCode: '+974', flag: '🇶🇦', localDigitsMin: 8, localDigitsMax: 8 },
  { name: 'Kuwait', code: 'KW', dialCode: '+965', flag: '🇰🇼', localDigitsMin: 8, localDigitsMax: 8 },
  { name: 'Bahrain', code: 'BH', dialCode: '+973', flag: '🇧🇭', localDigitsMin: 8, localDigitsMax: 8 },
  { name: 'Oman', code: 'OM', dialCode: '+968', flag: '🇴🇲', localDigitsMin: 8, localDigitsMax: 8 },
  { name: 'Jordan', code: 'JO', dialCode: '+962', flag: '🇯🇴', localDigitsMin: 9, localDigitsMax: 9 },
  { name: 'Lebanon', code: 'LB', dialCode: '+961', flag: '🇱🇧', localDigitsMin: 7, localDigitsMax: 8 },
  { name: 'Iraq', code: 'IQ', dialCode: '+964', flag: '🇮🇶', localDigitsMin: 10, localDigitsMax: 10 },
  { name: 'Syria', code: 'SY', dialCode: '+963', flag: '🇸🇾', localDigitsMin: 9, localDigitsMax: 9 },
  { name: 'Yemen', code: 'YE', dialCode: '+967', flag: '🇾🇪', localDigitsMin: 9, localDigitsMax: 9 },
  { name: 'Palestine', code: 'PS', dialCode: '+970', flag: '🇵🇸', localDigitsMin: 9, localDigitsMax: 9 },
  { name: 'Sudan', code: 'SD', dialCode: '+249', flag: '🇸🇩', localDigitsMin: 9, localDigitsMax: 9 },
  { name: 'Mauritania', code: 'MR', dialCode: '+222', flag: '🇲🇷', localDigitsMin: 8, localDigitsMax: 8 },
]

const COUNTRY_ALIASES: Record<string, string> = {
  tunisia: 'TN',
  morocco: 'MA',
  algeria: 'DZ',
  libya: 'LY',
  egypt: 'EG',
  'saudi arabia': 'SA',
  saudi: 'SA',
  ksa: 'SA',
  uae: 'AE',
  'united arab emirates': 'AE',
  emirates: 'AE',
  dubai: 'AE',
  qatar: 'QA',
  kuwait: 'KW',
  bahrain: 'BH',
  oman: 'OM',
  jordan: 'JO',
  lebanon: 'LB',
  iraq: 'IQ',
  syria: 'SY',
  yemen: 'YE',
  palestine: 'PS',
  sudan: 'SD',
  mauritania: 'MR',
}

const countriesByCode = new Map(MENA_COUNTRIES.map((country) => [country.code, country]))
const countriesByDialCode = [...MENA_COUNTRIES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length,
)

export function findMenaCountryByCode(code: string | null | undefined): MenaCountry | null {
  if (!code) return null
  return countriesByCode.get(code.toUpperCase()) ?? null
}

export function findMenaCountryByName(name: string | null | undefined): MenaCountry | null {
  if (!name) return null
  const normalized = name.trim().toLowerCase()
  if (!normalized) return null

  const aliasCode = COUNTRY_ALIASES[normalized]
  if (aliasCode) return findMenaCountryByCode(aliasCode)

  return (
    MENA_COUNTRIES.find((country) => country.name.toLowerCase() === normalized) ??
    MENA_COUNTRIES.find((country) => normalized.includes(country.name.toLowerCase())) ??
    null
  )
}

export function findMenaCountryByDialCode(dialCode: string | null | undefined): MenaCountry | null {
  if (!dialCode) return null
  const normalized = dialCode.startsWith('+') ? dialCode : `+${dialCode.replace(/\D/g, '')}`
  return countriesByDialCode.find((country) => country.dialCode === normalized) ?? null
}

export function formatCountryOptionLabel(country: MenaCountry): string {
  return `${country.flag} ${country.name} (${country.dialCode})`
}
