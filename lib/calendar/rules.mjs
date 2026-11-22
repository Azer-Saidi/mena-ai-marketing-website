const LOCALES = { en: 'en-US', ar: 'ar-TN', fr: 'fr-FR' }

export function isPastDate(dateKey, todayKey) {
  return Boolean(dateKey && todayKey && dateKey < todayKey)
}

export function getWeekStart(date, firstDay = 1) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (result.getDay() - firstDay + 7) % 7
  result.setDate(result.getDate() - offset)
  return result
}

export function formatItemCount(count, lang = 'en') {
  const locale = LOCALES[lang] || LOCALES.en
  const number = new Intl.NumberFormat(locale).format(count)
  const plural = new Intl.PluralRules(locale).select(count)
  const labels = {
    en: plural === 'one' ? 'item' : 'items',
    fr: plural === 'one' ? 'élément' : 'éléments',
    ar: ({ zero: 'عنصر', one: 'عنصر', two: 'عنصران', few: 'عناصر', many: 'عنصرًا', other: 'عنصر' })[plural] || 'عنصر',
  }
  return `${number} ${labels[lang] || labels.en}`
}

export function formatTimeInZone(value, lang = 'en', timeZone = 'UTC') {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return new Intl.DateTimeFormat(LOCALES[lang] || LOCALES.en, {
    hour: 'numeric', minute: '2-digit', timeZone,
  }).format(date)
}

export function getHourInZone(value, timeZone = 'UTC') {
  if (!value) return null
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return null
  return Number(new Intl.DateTimeFormat('en', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(date))
}

export function getDateTimeLocalInZone(value, timeZone = 'UTC') {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone,
  }).formatToParts(date).map((part) => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

export function zonedDateTimeToIso(value, timeZone = 'UTC') {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
  const target = Date.parse(`${value}:00Z`)
  if (!Number.isFinite(target)) return null
  let guess = target
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const local = getDateTimeLocalInZone(new Date(guess), timeZone)
    const represented = Date.parse(`${local}:00Z`)
    if (!Number.isFinite(represented)) return null
    guess += target - represented
  }
  return new Date(guess).toISOString()
}

export function buildFilterUrl(currentUrl, filters) {
  const url = new URL(currentUrl, 'https://mena-ai.local')
  for (const [key, value] of Object.entries(filters)) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  return `${url.pathname}${url.search}${url.hash}`
}

export function getMarketMarkers(year, country, marketDates) {
  const entries = marketDates[country] || []
  const result = []
  for (const entry of entries) {
    if (entry.kind === 'fixed') {
      result.push({ ...entry, dateKey: `${year}-${String(entry.month + 1).padStart(2, '0')}-${String(entry.day).padStart(2, '0')}`, approximate: true })
    } else if (entry.kind === 'black-friday') {
      const first = new Date(year, 10, 1)
      const firstFriday = 1 + ((5 - first.getDay() + 7) % 7)
      result.push({ ...entry, dateKey: `${year}-11-${String(firstFriday + 21).padStart(2, '0')}`, approximate: false })
    } else if (entry.kind === 'hijri') {
      const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', day: 'numeric' })
      for (let month = 0; month < 12; month += 1) {
        const days = new Date(year, month + 1, 0).getDate()
        for (let day = 1; day <= days; day += 1) {
          const parts = Object.fromEntries(formatter.formatToParts(new Date(year, month, day)).map((part) => [part.type, part.value]))
          if (Number(parts.month) === entry.month && Number(parts.day) === entry.day) {
            result.push({ ...entry, dateKey: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, approximate: true })
            break
          }
        }
      }
    }
  }
  return result
}
