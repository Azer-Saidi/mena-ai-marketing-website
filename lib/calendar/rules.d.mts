export function isPastDate(dateKey: string, todayKey: string): boolean
export function getWeekStart(date: Date, firstDay?: number): Date
export function formatItemCount(count: number, lang?: 'en' | 'ar' | 'fr'): string
export function formatTimeInZone(value: string | Date | null, lang?: 'en' | 'ar' | 'fr', timeZone?: string): string
export function getHourInZone(value: string | Date | null, timeZone?: string): number | null
export function getDateTimeLocalInZone(value: string | Date | null, timeZone?: string): string
export function zonedDateTimeToIso(value: string, timeZone?: string): string | null
export function buildFilterUrl(currentUrl: string, filters: Record<string, string | null | undefined>): string
export function getMarketMarkers(year: number, country: string, marketDates: Record<string, Array<{ id: string; label: string; kind: string; month?: number; day?: number }>>): Array<{ id: string; label: string; dateKey: string; approximate: boolean }>
