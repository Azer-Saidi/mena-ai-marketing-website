'use client'

import * as React from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Camera, CalendarDays, Check, ChevronLeft, ChevronRight, ExternalLink, Filter, Plus, RefreshCw, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useApp } from '@/components/providers'
import { formatDate } from '@/lib/format'
import { resolveApiError, resolveApiWarning } from '@/lib/resolve-api-message'
import { buildFilterUrl, formatItemCount, formatTimeInZone, getDateTimeLocalInZone, getHourInZone, getMarketMarkers, getWeekStart, isPastDate, zonedDateTimeToIso } from '@/lib/calendar/rules.mjs'
import { cn } from '@/lib/utils'
import marketDates from '@/lib/calendar/market-dates.json'
import type { TranslationKey } from '@/lib/i18n'

type CalendarViewMode = 'month' | 'week' | 'agenda'
type CalendarStatus = 'draft' | 'scheduled' | 'published' | 'failed' | 'approved' | 'handed_off'
type CalendarItem = { id: string; title: string; content: string; platform: string; scheduled_for: string | null; status: CalendarStatus; created_at: string; posted_at?: string | null }
type Filters = { channel: string; campaign: string; status: string; holidays: boolean; past: boolean; weekStart: number }

const CHANNELS = ['instagram', 'facebook', 'whatsapp_status', 'tiktok', 'email']
const CAMPAIGN_COLORS = ['#0f766e', '#1d4ed8', '#7e22ce', '#b45309', '#be123c', '#3f6212']
const TIME_ZONES: Record<string, string> = { SA: 'Asia/Riyadh', BH: 'Asia/Bahrain', QA: 'Asia/Qatar', TN: 'Africa/Tunis' }
const COUNTRY_CODES: Record<string, string> = { 'SAUDI ARABIA': 'SA', SAUDI: 'SA', BAHRAIN: 'BH', QATAR: 'QA', TUNISIA: 'TN' }
const STATUS_KEYS: Record<string, TranslationKey> = {
  draft: 'form.calendar.status.draft', scheduled: 'form.calendar.status.scheduled',
  published: 'form.calendar.status.published', failed: 'form.calendar.status.failed',
  approved: 'form.calendar.status.scheduled', handed_off: 'form.calendar.status.scheduled',
}
const STATUS_OPTIONS = ['draft', 'approved', 'handed_off', 'published', 'past_due']
const platformLabels: Record<string, string> = { instagram: 'Instagram', facebook: 'Facebook', whatsapp_status: 'WhatsApp', tiktok: 'TikTok', email: 'Email' }

const ChannelIcon = ({ channel }: { channel: string }) => {
  if (channel === 'instagram') return <Camera className="size-3.5 shrink-0" aria-hidden="true" />
  const label = channel === 'facebook' ? 'f' : channel === 'whatsapp_status' ? 'W' : channel === 'tiktok' ? '♪' : '✉'
  return <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center rounded bg-muted text-[10px] font-bold">{label}</span>
}

function dateKey(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

function dateFromKey(key: string) { return new Date(`${key}T12:00:00`) }
function keyFromDate(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }
function addDays(date: Date, amount: number) { const next = new Date(date); next.setDate(next.getDate() + amount); return next }
function campaignFor(item: CalendarItem) { return item.title.trim() || 'General' }
function campaignColor(name: string, names: string[]) { return CAMPAIGN_COLORS[Math.max(0, names.indexOf(name)) % CAMPAIGN_COLORS.length] }

export function CalendarView({ accountKey, country = '', firstDayOfWeek = 1 }: { accountKey: string; country?: string; firstDayOfWeek?: 0 | 1 }) {
  const { t, lang } = useApp()
  const searchParams = useSearchParams()
  const locale = lang === 'ar' ? 'ar-TN' : lang === 'fr' ? 'fr-FR' : 'en-US'
  const countryValue = country.trim().toUpperCase()
  const countryCode = COUNTRY_CODES[countryValue] || countryValue
  const timeZone = TIME_ZONES[countryCode] || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const preferenceKey = `mena-ai-calendar-preferences-${accountKey}`
  const [todayKey, setTodayKey] = React.useState('')
  const [nowTimestamp, setNowTimestamp] = React.useState(0)
  const [ready, setReady] = React.useState(false)
  const [view, setView] = React.useState<CalendarViewMode>(() => {
    const requested = searchParams.get('view')
    return requested === 'week' || requested === 'agenda' || requested === 'month' ? requested : 'month'
  })
  const [cursor, setCursor] = React.useState(() => new Date())
  const [items, setItems] = React.useState<CalendarItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [warning, setWarning] = React.useState('')
  const [error, setError] = React.useState('')
  const [selectedItem, setSelectedItem] = React.useState<CalendarItem | null>(null)
  const [selectedDayKey, setSelectedDayKey] = React.useState<string | null>(null)
  const [filters, setFilters] = React.useState<Filters>({ channel: '', campaign: '', status: '', holidays: true, past: false, weekStart: firstDayOfWeek })
  const [showMoveConfirm, setShowMoveConfirm] = React.useState<{ item: CalendarItem; dateKey: string; dateTime?: string } | null>(null)
  const [keyboardMove, setKeyboardMove] = React.useState<{ item: CalendarItem; date: Date } | null>(null)
  const [dragOverDate, setDragOverDate] = React.useState<string | null>(null)

  const tx = React.useCallback((en: string, ar: string, fr: string) => lang === 'ar' ? ar : lang === 'fr' ? fr : en, [lang])
  const displayDate = React.useCallback((key: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }) => {
    const [year, month, day] = key.split('-').map(Number)
    return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day, 12)))
  }, [locale])

  React.useEffect(() => {
    let hasSavedView = false
    const initializeTimer = window.setTimeout(() => {
      const localToday = dateKey(new Date(), timeZone)
      setTodayKey(localToday)
      setCursor(dateFromKey(localToday))
      try {
        const saved = JSON.parse(localStorage.getItem(preferenceKey) || '{}')
        hasSavedView = ['month', 'week', 'agenda'].includes(saved.view)
        setFilters((current) => ({
          ...current,
          channel: searchParams.get('channel') ?? saved.channel ?? '',
          campaign: searchParams.get('campaign') ?? saved.campaign ?? '',
          status: searchParams.get('status') ?? saved.status ?? '',
          holidays: searchParams.has('holidays') ? searchParams.get('holidays') !== 'false' : saved.holidays ?? true,
          past: searchParams.has('past') ? searchParams.get('past') === 'true' : saved.past === true,
          weekStart: Number(searchParams.get('weekStart') ?? firstDayOfWeek) === 0 ? 0 : 1,
        }))
        if (!searchParams.get('view') && hasSavedView) setView(saved.view)
      } catch { /* ignore invalid local preferences */ }
      setReady(true)
    }, 0)
    const media = window.matchMedia('(max-width: 767px)')
    const update = () => { if (media.matches && !searchParams.get('view')) window.setTimeout(() => { if (!hasSavedView) setView('agenda') }, 0) }
    update()
    media.addEventListener('change', update)
    return () => { window.clearTimeout(initializeTimer); media.removeEventListener('change', update) }
  }, [firstDayOfWeek, preferenceKey, searchParams, timeZone])

  const range = React.useMemo(() => {
    if (view === 'week') {
      const start = getWeekStart(cursor, filters.weekStart)
      return { start, end: addDays(start, 7) }
    }
    if (view === 'agenda') {
      const start = filters.past ? addDays(cursor, -90) : dateFromKey(todayKey || keyFromDate(cursor))
      return { start, end: addDays(start, 180) }
    }
    const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const firstOffset = (start.getDay() - filters.weekStart + 7) % 7
    const gridStart = addDays(start, -firstOffset)
    const end = addDays(gridStart, 42)
    return { start: gridStart, end }
  }, [cursor, filters.past, filters.weekStart, todayKey, view])

  const fetchItems = React.useCallback(async () => {
    if (!ready) return
    setLoading(true); setError('')
    try {
      const from = keyFromDate(range.start)
      const to = keyFromDate(range.end)
      const response = await fetch(`/api/calendar?from=${from}&to=${to}&timezone=${encodeURIComponent(timeZone)}`)
      const data = await response.json()
      if (response.status === 401) { window.location.href = '/login?next=/dashboard/calendar'; return }
      if (!response.ok) throw new Error(resolveApiError(data, t) || t('form.calendar.error.loadFailed'))
      setItems(Array.isArray(data.items) ? data.items : [])
      setWarning(resolveApiWarning(data, t) ?? '')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('form.calendar.error.loadFailed'))
    } finally { setLoading(false) }
  }, [ready, range, timeZone, t])

  React.useEffect(() => {
    const timer = window.setTimeout(() => { void fetchItems() }, 0)
    return () => window.clearTimeout(timer)
  }, [fetchItems])

  React.useEffect(() => {
    const timer = window.setTimeout(() => setNowTimestamp(Date.now()), 0)
    const interval = window.setInterval(() => setNowTimestamp(Date.now()), 60_000)
    return () => { window.clearTimeout(timer); window.clearInterval(interval) }
  }, [])

  const setFilter = (key: keyof Filters, value: string | boolean | number) => {
    const next = { ...filters, [key]: value }
    setFilters(next)
    try { localStorage.setItem(preferenceKey, JSON.stringify({ ...next, view })) } catch { /* storage can be disabled */ }
    const url = buildFilterUrl(window.location.href, { channel: next.channel as string, campaign: next.campaign as string, status: next.status as string, view, past: String(next.past), weekStart: String(next.weekStart), holidays: String(next.holidays) })
    window.history.replaceState(null, '', url)
  }

  const setViewAndUrl = (next: CalendarViewMode) => {
    setView(next)
    try { localStorage.setItem(preferenceKey, JSON.stringify({ ...filters, view: next })) } catch { /* storage can be disabled */ }
    const url = buildFilterUrl(window.location.href, { view: next })
    window.history.replaceState(null, '', url)
  }

  const clearFilters = () => {
    const next = { ...filters, channel: '', campaign: '', status: '', past: false }
    setFilters(next)
    try { localStorage.setItem(preferenceKey, JSON.stringify({ ...next, view })) } catch { /* storage can be disabled */ }
    const url = buildFilterUrl(window.location.href, { channel: '', campaign: '', status: '', past: '' })
    window.history.replaceState(null, '', url)
  }

  const movePeriod = (direction: -1 | 1) => setCursor((current) => view === 'month'
    ? new Date(current.getFullYear(), current.getMonth() + direction, 1)
    : addDays(current, direction * (view === 'week' ? 7 : 30)))

  const todayPeriod = view === 'month'
    ? cursor.getFullYear() === dateFromKey(todayKey || keyFromDate(new Date())).getFullYear() && cursor.getMonth() === dateFromKey(todayKey || keyFromDate(new Date())).getMonth()
    : view === 'week' ? keyFromDate(getWeekStart(cursor, filters.weekStart)) === keyFromDate(getWeekStart(dateFromKey(todayKey || keyFromDate(new Date())), filters.weekStart))
      : keyFromDate(cursor) === todayKey

  const visibleItems = React.useMemo(() => items.filter((item) => {
    if (item.scheduled_for) {
      const key = dateKey(new Date(item.scheduled_for), timeZone)
      if (key < keyFromDate(range.start) || key >= keyFromDate(range.end)) return false
    }
    if (filters.channel && item.platform !== filters.channel) return false
    if (filters.campaign && campaignFor(item) !== filters.campaign) return false
    const overdue = item.status !== 'published' && Boolean(nowTimestamp && item.scheduled_for && new Date(item.scheduled_for).getTime() < nowTimestamp)
    if (filters.status === 'past_due' && !overdue) return false
    if (filters.status && filters.status !== 'past_due' && item.status !== filters.status) return false
    return true
  }), [items, filters.channel, filters.campaign, filters.status, timeZone, range, nowTimestamp])

  const dayMap = React.useMemo(() => {
    const map: Record<string, CalendarItem[]> = {}
    for (const item of visibleItems) {
      if (!item.scheduled_for) continue
      const key = dateKey(new Date(item.scheduled_for), timeZone)
      ;(map[key] ||= []).push(item)
    }
    return map
  }, [visibleItems, timeZone])

  const campaignNames = React.useMemo(() => Array.from(new Set(visibleItems.map(campaignFor))).sort(), [visibleItems])
  const markers = React.useMemo(() => {
    const years = Array.from({ length: range.end.getFullYear() - range.start.getFullYear() + 1 }, (_, index) => range.start.getFullYear() + index)
    return years.flatMap((year) => getMarketMarkers(year, countryCode, marketDates))
  }, [countryCode, range])
  const selectedMarkerDates = filters.holidays ? markers : []
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(range.start, index))
  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  const monthOffset = (monthStart.getDay() - filters.weekStart + 7) % 7
  const monthCells = Array.from({ length: 42 }, (_, index) => {
    const date = addDays(monthStart, index - monthOffset)
    return { date, key: keyFromDate(date), inMonth: date.getMonth() === cursor.getMonth() }
  })
  const weekDayNames = Array.from({ length: 7 }, (_, index) => formatDate(addDays(new Date(2024, 0, filters.weekStart), index), lang, { weekday: 'short' }))
  const title = view === 'month'
    ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(cursor.getFullYear(), cursor.getMonth(), 1, 12)))
    : view === 'week'
      ? `${displayDate(keyFromDate(range.start), { month: 'short', day: 'numeric' })} – ${displayDate(keyFromDate(addDays(range.end, -1)), { month: 'short', day: 'numeric', year: 'numeric' })}`
      : tx('Upcoming agenda', 'جدول الأعمال القادم', 'Agenda à venir')

  const statusFor = (item: CalendarItem) => item.status !== 'published' && item.scheduled_for && nowTimestamp && new Date(item.scheduled_for).getTime() < nowTimestamp ? 'past_due' : item.status
  const statusLabel = (item: CalendarItem) => {
    const status = statusFor(item)
    if (status === 'past_due') return t('form.calendar.pastDue')
    if (status === 'published') return tx('Posted', 'تم النشر', 'Publié')
    if (status === 'approved') return tx('Approved', 'تمت الموافقة', 'Approuvé')
    if (status === 'handed_off') return tx('Handed off', 'تم التسليم', 'Transmis')
    return t(STATUS_KEYS[status] || STATUS_KEYS.draft)
  }

  const changeItem = async (item: CalendarItem, body: Record<string, unknown>) => {
    const response = await fetch(`/api/calendar/${encodeURIComponent(item.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const data = await response.json()
    if (!response.ok) throw new Error(resolveApiError(data, t))
    setItems((current) => current.map((entry) => entry.id === item.id ? data.item : entry))
    setSelectedItem(data.item)
  }

  const confirmMove = async () => {
    if (!showMoveConfirm) return
    const { item, dateKey: target } = showMoveConfirm
    if (isPastDate(target, todayKey)) return
    const priorLocal = showMoveConfirm.dateTime || (item.scheduled_for ? getDateTimeLocalInZone(item.scheduled_for, timeZone) : `${target}T10:00`)
    const time = priorLocal.includes('T') ? priorLocal.slice(11) : '10:00'
    const scheduledFor = zonedDateTimeToIso(`${target}T${time}`, timeZone)
    if (!scheduledFor || new Date(scheduledFor).getTime() < Date.now()) return
    try { await changeItem(item, { scheduledFor }); setShowMoveConfirm(null); setKeyboardMove(null) }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not reschedule this post.') }
  }

  const reschedule = async (item: CalendarItem, target: string) => {
    const targetKey = target.slice(0, 10)
    if (isPastDate(targetKey, todayKey)) return
    setShowMoveConfirm({ item, dateKey: targetKey, dateTime: target.includes('T') ? target : undefined })
  }

  const openGenerator = (item: CalendarItem) => {
    sessionStorage.setItem('mena-ai-calendar-handoff', JSON.stringify({ topic: item.title, content: item.content, postId: item.id }))
    window.location.assign('/dashboard/post-generator?from=calendar')
  }

  const markPosted = async (item: CalendarItem) => {
    if (!window.confirm(tx('Mark this post as posted? This records the time you confirm it.', 'هل تريد تسجيل هذا المنشور كمنشور؟ سيتم تسجيل وقت التأكيد.', 'Marquer cette publication comme publiée ? L’heure de confirmation sera enregistrée.'))) return
    try { await changeItem(item, { markedPosted: true }) }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not update this post.') }
  }

  const beginKeyboardMove = (item: CalendarItem) => setKeyboardMove({ item, date: dateFromKey(item.scheduled_for ? dateKey(new Date(item.scheduled_for), timeZone) : todayKey) })
  const keyItem = (event: React.KeyboardEvent, item: CalendarItem) => {
    if (keyboardMove?.item.id !== item.id) { if (event.key === 'Enter') { event.preventDefault(); beginKeyboardMove(item) }; return }
    if (event.key === 'Escape') { setKeyboardMove(null); return }
    if (event.key === 'Enter') { event.preventDefault(); setShowMoveConfirm({ item, dateKey: keyFromDate(keyboardMove.date) }); return }
    const delta = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' ? -7 : event.key === 'ArrowDown' ? 7 : 0
    if (delta) { event.preventDefault(); const next = addDays(keyboardMove.date, delta); if (!isPastDate(keyFromDate(next), todayKey)) setKeyboardMove({ item, date: next }) }
  }

  const itemCard = (item: CalendarItem, compact = false) => {
    const campaign = campaignFor(item)
    const overdue = statusFor(item) === 'past_due'
    const color = campaignColor(campaign, campaignNames)
    const itemHour = item.scheduled_for ? getHourInZone(item.scheduled_for, timeZone) : null
    const timeLabel = !item.scheduled_for || itemHour === 0 ? t('form.calendar.noTime') : formatTimeInZone(item.scheduled_for, lang, timeZone)
    return <button key={item.id} type="button" draggable={item.status !== 'published'} title={item.title} aria-label={`${item.title}, ${platformLabels[item.platform] || item.platform}, ${timeLabel}, ${statusLabel(item)}. Press Enter to select, then use arrow keys to reschedule.`} onClick={() => setSelectedItem(item)} onKeyDown={(event) => keyItem(event, item)} onDragStart={(event) => { event.dataTransfer.setData('text/plain', item.id); event.dataTransfer.effectAllowed = 'move' }} className={cn('flex min-h-11 w-full min-w-0 items-center gap-1.5 overflow-hidden rounded-md border px-1.5 text-start text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', isPastDate(item.scheduled_for ? dateKey(new Date(item.scheduled_for), timeZone) : '', todayKey) && 'opacity-75')} style={{ borderInlineStartColor: color, borderInlineStartWidth: 3 }}>
      <ChannelIcon channel={item.platform} />
      <span className="shrink-0 text-[10px] text-muted-foreground">{timeLabel}</span>
      <span className="min-w-0 flex-1 truncate" title={item.title}>{item.title}</span>
      <span className={cn('shrink-0 rounded px-1 py-0.5 text-[9px] font-semibold', overdue ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300' : item.status === 'published' ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300' : 'bg-muted text-foreground')} title={campaign}>{statusLabel(item)}</span>
      {keyboardMove?.item.id === item.id && <span className="sr-only" aria-live="polite">{tx('Move target', 'الموعد الجديد', 'Nouvelle date')}: {displayDate(keyFromDate(keyboardMove.date))}</span>}
      {compact && <span className="sr-only">{campaign}</span>}
    </button>
  }

  const defaultPostDateTime = (key: string) => {
    if (key > todayKey) return `${key}T10:00`
    if (!nowTimestamp) return `${key}T10:00`
    const now = getDateTimeLocalInZone(new Date(nowTimestamp), timeZone)
    const hour = Number(now.slice(11, 13))
    const next = hour >= 23 ? '23:59' : `${String(hour + 1).padStart(2, '0')}:00`
    return `${key}T${next}`
  }
  const addButton = (key: string) => !isPastDate(key, todayKey) && <Link href={`/dashboard/post-generator?scheduledFor=${encodeURIComponent(defaultPostDateTime(key))}`} aria-label={`${tx('Add post on', 'إضافة منشور في', 'Ajouter un post le')} ${displayDate(key, { day: 'numeric', month: 'long', year: 'numeric' })}`} title={tx('Add post', 'إضافة منشور', 'Ajouter un post')} className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground opacity-0 group-hover/day:opacity-100 hover:bg-primary/10 hover:text-primary focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Plus className="size-4" /></Link>

  const dayCell = (key: string, day: number, inMonth = true) => {
    const dayItems = dayMap[key] || []
    const isToday = key === todayKey
    const isPast = isPastDate(key, todayKey)
    const holiday = selectedMarkerDates.filter((marker) => marker.dateKey === key)
    return <div key={key} data-calendar-date={key} tabIndex={0} role="group" aria-label={`${displayDate(key, { dateStyle: 'full' })}, ${formatItemCount(dayItems.length, lang)}`} onKeyDown={(event) => { if (event.target !== event.currentTarget) return; const rtl = lang === 'ar'; const delta = event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : event.key === 'ArrowRight' ? (rtl ? -1 : 1) : event.key === 'ArrowUp' ? -7 : event.key === 'ArrowDown' ? 7 : 0; if (!delta) return; event.preventDefault(); const next = addDays(dateFromKey(key), delta); document.querySelector<HTMLElement>(`[data-calendar-date="${keyFromDate(next)}"]`)?.focus() }} onDragOver={(event) => { if (!isPast) { event.preventDefault(); setDragOverDate(key) } }} onDragLeave={() => setDragOverDate(null)} onDrop={(event) => { event.preventDefault(); setDragOverDate(null); if (isPast) return; const item = items.find((entry) => entry.id === event.dataTransfer.getData('text/plain')); if (item) void reschedule(item, key) }} className={cn('group/day min-h-28 min-w-0 border-b border-e border-border/40 p-1.5 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-32 sm:p-2', !inMonth && 'bg-muted/10 text-muted-foreground', isPast && 'bg-muted/10', isToday && 'bg-primary/5', dragOverDate === key && 'bg-primary/15 ring-2 ring-inset ring-primary')}>
      <div className={cn('mb-1 flex min-h-8 items-center justify-between gap-1 rounded-md px-1', isToday && 'bg-primary/10')}>
        <button type="button" onClick={() => setSelectedDayKey(key)} aria-label={displayDate(key, { dateStyle: 'full' })} className={cn('inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', isToday && 'bg-primary text-primary-foreground')}>{day}</button>
        <span className="hidden truncate text-[10px] text-muted-foreground sm:inline" title={formatItemCount(dayItems.length, lang)}>{dayItems.length > 0 ? formatItemCount(dayItems.length, lang) : ''}</span>
        {addButton(key)}
      </div>
      <div className="grid gap-1">
        {holiday.map((marker) => <span key={marker.id} title={`${marker.label}${marker.approximate ? ' · Verify date' : ''}`} className="truncate rounded bg-amber-500/10 px-1 py-0.5 text-[9px] font-medium text-amber-800 dark:text-amber-300">{marker.label}{marker.approximate ? ' · Verify date' : ''}</span>)}
        {dayItems.slice(0, dayItems.length > 3 ? 2 : 3).map((item) => itemCard(item, true))}
        {dayItems.length > 3 && <button type="button" className="min-h-9 text-start text-[10px] font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" onClick={() => setSelectedDayKey(key)}>+{dayItems.length - 2} {tx('more', 'المزيد', 'de plus')} · {formatItemCount(dayItems.length, lang)}</button>}
      </div>
    </div>
  }

  const openDetail = selectedItem
  const pendingTargetLocal = showMoveConfirm && (showMoveConfirm.dateTime || `${showMoveConfirm.dateKey}T${showMoveConfirm.item.scheduled_for ? getDateTimeLocalInZone(showMoveConfirm.item.scheduled_for, timeZone).slice(11) : '10:00'}`)
  const pendingTargetIso = pendingTargetLocal ? zonedDateTimeToIso(pendingTargetLocal, timeZone) : null
  const pendingMoveIsPast = Boolean(showMoveConfirm && (isPastDate(showMoveConfirm.dateKey, todayKey) || !pendingTargetIso || Boolean(nowTimestamp && new Date(pendingTargetIso).getTime() < nowTimestamp)))
  const todayButtonLabel = tx('Today', 'اليوم', 'Aujourd’hui')
  const noItemsMessage = tx('Nothing planned', 'لا توجد خطط', 'Rien de prévu')

  return <div className="grid min-w-0 gap-5" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
    {fetchWarning(warning, t('form.calendar.demoMode'))}
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"><span>{error}</span><Button variant="outline" size="sm" onClick={() => void fetchItems()}><RefreshCw className="me-2 size-4" />{tx('Retry', 'إعادة المحاولة', 'Réessayer')}</Button></div>}

    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" aria-label={tx('Previous period', 'الفترة السابقة', 'Période précédente')} onClick={() => movePeriod(-1)}><ChevronLeft className={cn('size-4', lang === 'ar' && 'rotate-180')} /></Button>
        <h2 className="min-w-[170px] text-center font-heading text-lg font-bold sm:min-w-[230px] sm:text-xl">{title}</h2>
        <Button variant="outline" size="icon" aria-label={tx('Next period', 'الفترة التالية', 'Période suivante')} onClick={() => movePeriod(1)}><ChevronRight className={cn('size-4', lang === 'ar' && 'rotate-180')} /></Button>
        <Button variant="outline" disabled={todayPeriod} onClick={() => setCursor(dateFromKey(todayKey))} className="min-h-10">{todayButtonLabel}</Button>
      </div>
      <div className="flex min-h-11 items-center rounded-xl border border-border bg-card p-1" role="group" aria-label={tx('Calendar view', 'عرض التقويم', 'Vue du calendrier')}>
        {(['month', 'week', 'agenda'] as const).map((option) => <button key={option} type="button" aria-pressed={view === option} onClick={() => setViewAndUrl(option)} className={cn('min-h-9 rounded-lg px-3 text-xs font-semibold capitalize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', view === option ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}>{tx(option === 'month' ? 'Month' : option === 'week' ? 'Week' : 'Agenda', option === 'month' ? 'شهر' : option === 'week' ? 'أسبوع' : 'قائمة', option === 'month' ? 'Mois' : option === 'week' ? 'Semaine' : 'Agenda')}</button>)}
      </div>
    </div>

    <div className="flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 p-3 text-xs text-muted-foreground"><CalendarDays className="size-4 shrink-0 text-primary" />{t('form.calendar.planningHint')}</div>

    <section className="grid gap-3 rounded-2xl border border-border/60 bg-card p-3 sm:p-4" aria-label={tx('Calendar filters', 'تصفية التقويم', 'Filtres du calendrier')}>
      <div className="flex items-center gap-2 text-sm font-semibold"><Filter className="size-4 text-primary" />{tx('Filters', 'الفلاتر', 'Filtres')}</div>
      <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <select aria-label={tx('Channel', 'القناة', 'Canal')} value={filters.channel} onChange={(e) => setFilter('channel', e.target.value)} className="h-11 min-w-0 rounded-lg border border-border bg-background px-3 text-sm"><option value="">{tx('All channels', 'كل القنوات', 'Tous les canaux')}</option>{CHANNELS.map((channel) => <option key={channel} value={channel}>{channel.replace('_status', '').replace(/^./, (letter) => letter.toUpperCase())}</option>)}</select>
        <select aria-label={tx('Campaign', 'الحملة', 'Campagne')} value={filters.campaign} onChange={(e) => setFilter('campaign', e.target.value)} className="h-11 min-w-0 rounded-lg border border-border bg-background px-3 text-sm"><option value="">{tx('All campaigns', 'كل الحملات', 'Toutes les campagnes')}</option>{Array.from(new Set(items.map(campaignFor))).map((name) => <option key={name} value={name}>{name}</option>)}</select>
        <select aria-label={tx('Status', 'الحالة', 'Statut')} value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className="h-11 min-w-0 rounded-lg border border-border bg-background px-3 text-sm"><option value="">{tx('All statuses', 'كل الحالات', 'Tous les statuts')}</option>{STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status === 'past_due' ? t('form.calendar.pastDue') : status === 'published' ? tx('Posted', 'تم النشر', 'Publié') : status === 'approved' ? tx('Approved', 'تمت الموافقة', 'Approuvé') : status === 'handed_off' ? tx('Handed off', 'تم التسليم', 'Transmis') : t(STATUS_KEYS[status])}</option>)}</select>
        <label className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm"><input type="checkbox" checked={filters.holidays} onChange={(e) => setFilter('holidays', e.target.checked)} className="size-4 accent-primary" />{tx('Market dates', 'مواعيد السوق', 'Dates du marché')}</label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {filters.channel && <button onClick={() => setFilter('channel', '')} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs">{filters.channel}<X className="size-3" /></button>}
        {filters.campaign && <button onClick={() => setFilter('campaign', '')} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs">{filters.campaign}<X className="size-3" /></button>}
        {filters.status && <button onClick={() => setFilter('status', '')} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs">{filters.status}<X className="size-3" /></button>}
        {filters.past && <button onClick={() => setFilter('past', false)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs">{tx('Past items', '\u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0627\u0644\u0633\u0627\u0628\u0642\u0629', '\u00c9l\u00e9ments pass\u00e9s')}<X className="size-3" /></button>}
        {(filters.channel || filters.campaign || filters.status || filters.past) && <button onClick={clearFilters} className="min-h-9 px-2 text-xs font-semibold text-primary underline">{tx('Clear all', 'مسح الكل', 'Tout effacer')}</button>}
      </div>
      <div className="flex flex-wrap items-center gap-2" aria-label={tx('Campaign color legend', 'دليل ألوان الحملات', 'Légende des campagnes')}>
        {campaignNames.slice(0, 6).map((name, index) => <span key={name} className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border px-2.5 text-[11px]"><span className="size-2.5 rounded-full" style={{ backgroundColor: CAMPAIGN_COLORS[index] }} />{name}</span>)}
      </div>
    </section>

    {loading ? <div aria-busy="true" className="grid gap-2 rounded-2xl border border-border bg-card p-3"><div className="grid grid-cols-7 gap-2">{Array.from({ length: 42 }, (_, index) => <div key={index} className="h-24 animate-pulse rounded-lg bg-muted/50" />)}</div></div> : <>
      {visibleItems.length === 0 && view === 'month' && <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-5 py-10 text-center"><h3 className="font-semibold">{tx('Nothing planned this month', 'لا توجد خطط لهذا الشهر', 'Rien de prévu ce mois-ci')}</h3><div className="flex flex-wrap justify-center gap-2"><Link href="/dashboard/post-generator" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"><Plus className="size-4" />{tx('New Post', 'منشور جديد', 'Nouveau post')}</Link><Link href="/dashboard/post-generator" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm">{tx('Open Post Generator', 'فتح منشئ المنشورات', 'Ouvrir le générateur')}<ExternalLink className="size-4" /></Link></div></div>}
      {view === 'month' && <div className="overflow-x-auto rounded-2xl border border-border/50 bg-card shadow-sm"><div className="min-w-[700px]">
        <div className="grid grid-cols-7 border-b border-border/50 bg-muted/30">{weekDayNames.map((name, index) => <div key={`${name}-${index}`} className="py-3 text-center text-xs font-semibold text-muted-foreground">{name}</div>)}</div>
        <div className="grid grid-cols-7">{monthCells.map(({ key, date, inMonth }) => dayCell(key, date.getDate(), inMonth))}</div>
      </div></div>}

      {view === 'week' && <div className="overflow-auto rounded-2xl border border-border/50 bg-card" aria-label={tx('Weekly calendar', 'التقويم الأسبوعي', 'Calendrier hebdomadaire')}><div className="min-w-[900px]">
        <div className="grid grid-cols-[72px_repeat(7,minmax(110px,1fr))] border-b border-border/60 bg-muted/30"><div className="p-2 text-xs text-muted-foreground">{tx('All day', 'طوال اليوم', 'Toute la journée')}</div>{weekDates.map((day) => <div key={keyFromDate(day)} className="border-s border-border/40 p-2 text-center text-xs font-semibold">{displayDate(keyFromDate(day), { weekday: 'short', day: 'numeric' })}<div className="mt-1 grid gap-1">{(dayMap[keyFromDate(day)] || []).filter((item) => !item.scheduled_for || getHourInZone(item.scheduled_for, timeZone) === 0).map((item) => itemCard(item))}</div></div>)}</div>
        <div className="max-h-[65vh] overflow-y-auto"><div className="grid grid-cols-[72px_repeat(7,minmax(110px,1fr))]">{Array.from({ length: 24 }, (_, hour) => <React.Fragment key={hour}><div className="h-14 border-b border-e border-border/40 px-2 pt-1 text-[10px] text-muted-foreground">{new Intl.DateTimeFormat(locale, { hour: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1, hour)))}</div>{weekDates.map((day) => { const key = keyFromDate(day); return <div key={`${key}-${hour}`} onDragOver={(event) => { if (!isPastDate(key, todayKey)) { event.preventDefault(); setDragOverDate(key) } }} onDragLeave={() => setDragOverDate(null)} onDrop={(event) => { event.preventDefault(); setDragOverDate(null); const item = items.find((entry) => entry.id === event.dataTransfer.getData('text/plain')); if (item && !isPastDate(key, todayKey)) void reschedule(item, key) }} className={cn('group min-h-14 border-b border-e border-border/40 p-1', dragOverDate === key && 'bg-primary/15 ring-2 ring-inset ring-primary')}>{(dayMap[key] || []).filter((item) => item.scheduled_for && getHourInZone(item.scheduled_for, timeZone) === hour && !(hour === 0)).map((item) => itemCard(item))}{!isPastDate(key, todayKey) && !(key === todayKey && hour <= Number(getDateTimeLocalInZone(new Date(nowTimestamp), timeZone).slice(11, 13))) && <button type="button" aria-label={`${tx('Add post on', 'إضافة منشور في', 'Ajouter un post le')} ${displayDate(key)} ${hour}:00`} onClick={() => { if (!isPastDate(key, todayKey)) window.location.assign(`/dashboard/post-generator?scheduledFor=${encodeURIComponent(`${key}T${String(hour).padStart(2, '0')}:00`)}`) }} className="group-hover:opacity-100 group/add flex min-h-11 w-full items-center justify-center rounded text-muted-foreground opacity-0 hover:bg-primary/10 hover:text-primary focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Plus className="size-3.5" /></button>}</div>})}</React.Fragment>)}</div></div>
      </div></div>}

      {view === 'agenda' && <section className="grid gap-3" aria-label={tx('Agenda', 'جدول الأعمال', 'Agenda')}>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={filters.past} onChange={(e) => setFilter('past', e.target.checked)} className="size-4 accent-primary" />{tx('Show past items', 'عرض العناصر السابقة', 'Afficher les éléments passés')}</label>
        {Object.keys(dayMap).sort().filter((key) => filters.past || key >= todayKey).map((key) => <article key={key} className="grid gap-2 rounded-2xl border border-border bg-card p-4"><h3 className="rounded-lg bg-primary/5 px-3 py-2 font-semibold">{displayDate(key, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</h3>{dayMap[key].map((item) => itemCard(item))}</article>)}
        {Object.keys(dayMap).length === 0 && <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">{noItemsMessage}</div>}
      </section>}
    </>}

    {campaignNames.length > 0 && <p className="text-end text-xs text-muted-foreground">{formatItemCount(visibleItems.length, lang)} · {timeZone}</p>}

    {openDetail && <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedItem(null) }}><section role="dialog" aria-modal="true" aria-labelledby="calendar-item-title" className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-border bg-card p-5 shadow-xl sm:rounded-2xl"><div className="mb-4 flex items-start justify-between gap-3"><div className="min-w-0"><h3 id="calendar-item-title" className="break-words font-heading text-lg font-bold">{openDetail.title}</h3><p className="mt-1 text-xs text-muted-foreground">{displayDate(openDetail.scheduled_for ? dateKey(new Date(openDetail.scheduled_for), timeZone) : todayKey, { dateStyle: 'full' })} · {openDetail.scheduled_for ? formatTimeInZone(openDetail.scheduled_for, lang, timeZone) : t('form.calendar.noTime')} · {platformLabels[openDetail.platform] || openDetail.platform}</p></div><Button variant="ghost" size="icon" aria-label={tx('Close details', 'إغلاق التفاصيل', 'Fermer les détails')} onClick={() => setSelectedItem(null)}><X className="size-4" /></Button></div>
        <p className="whitespace-pre-wrap break-words rounded-xl bg-background p-3 text-sm leading-6">{openDetail.content || openDetail.title}</p><div className="mt-3 flex flex-wrap items-center gap-2"><Badge variant="outline">{statusLabel(openDetail)}</Badge><Badge variant="outline" style={{ borderColor: campaignColor(campaignFor(openDetail), campaignNames) }}>{campaignFor(openDetail)}</Badge>{openDetail.posted_at && <span className="text-xs text-muted-foreground">{tx('Owner marked posted', 'سجّل المالك النشر', 'Publié selon le propriétaire')}: {formatTimeInZone(openDetail.posted_at, lang, timeZone)}</span>}</div>
        <details className="mt-4 rounded-xl border border-border p-3"><summary className="min-h-10 cursor-pointer text-sm font-semibold">{tx('Actions', 'الإجراءات', 'Actions')}</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">
          {statusFor(openDetail) === 'past_due' && <Button variant="outline" onClick={() => void markPosted(openDetail)} className="min-h-11"><Check className="me-2 size-4" />{tx('Mark as posted', 'تسجيل كمنشور', 'Marquer comme publié')}</Button>}
          <label className="grid gap-1 text-xs text-muted-foreground">{tx('Reschedule', 'إعادة الجدولة', 'Reprogrammer')}<input type="datetime-local" min={getDateTimeLocalInZone(new Date(), timeZone)} defaultValue={openDetail.scheduled_for ? getDateTimeLocalInZone(openDetail.scheduled_for, timeZone) : `${todayKey}T10:00`} onChange={(event) => { if (event.target.value) void reschedule(openDetail, event.target.value) }} className="min-h-11 rounded-lg border border-border bg-background px-2 text-sm text-foreground" /></label>
          <Button variant="outline" onClick={() => { void changeItem(openDetail, { status: 'handed_off' }).then(() => openGenerator(openDetail)).catch((err) => setError(err instanceof Error ? err.message : 'Could not hand off this post.')) }} className="min-h-11">{tx('Hand off to Post Generator', 'إرسال إلى منشئ المنشورات', 'Transmettre au générateur')}</Button>
          <Button variant="outline" onClick={() => { sessionStorage.setItem('mena-ai-calendar-visual', JSON.stringify({ topic: openDetail.title, content: openDetail.content })); window.location.assign('/dashboard/visuals?from=calendar') }} className="min-h-11">{tx('Open in Visual Studio', 'فتح في الاستوديو المرئي', 'Ouvrir dans Visual Studio')}</Button>
          {openDetail.status === 'draft' && <Button variant="outline" onClick={() => void changeItem(openDetail, { status: 'approved' })} className="min-h-11">{tx('Mark approved', 'تسجيل الموافقة', 'Marquer approuvé')}</Button>}
          {keyboardMove?.item.id === openDetail.id && <div className="sm:col-span-2 rounded-lg bg-primary/5 p-2 text-xs" aria-live="polite">{tx('Use arrow keys to choose a new date. Enter confirms; Escape cancels.', 'استخدم الأسهم لاختيار التاريخ. Enter للتأكيد وEscape للإلغاء.', 'Utilisez les flèches pour choisir une date. Entrée confirme, Échap annule.')}: {displayDate(keyFromDate(keyboardMove.date))}<div className="mt-2 flex gap-2"><Button size="sm" onClick={() => setShowMoveConfirm({ item: openDetail, dateKey: keyFromDate(keyboardMove.date) })}>{tx('Confirm date', 'تأكيد التاريخ', 'Confirmer la date')}</Button><Button size="sm" variant="outline" onClick={() => setKeyboardMove(null)}>{tx('Cancel', 'إلغاء', 'Annuler')}</Button></div></div>}
        </div></details></section></div>}

    {showMoveConfirm && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-labelledby="move-confirm-title" className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl"><h3 id="move-confirm-title" className="font-semibold">{tx('Confirm reschedule', 'تأكيد إعادة الجدولة', 'Confirmer la reprogrammation')}</h3><p className="mt-2 text-sm text-muted-foreground">{tx('Move this post to', 'نقل المنشور إلى', 'Déplacer ce post au')} {displayDate(showMoveConfirm.dateKey, { day: 'numeric', month: 'long', year: 'numeric' })}{pendingTargetIso ? ` ${tx('at', '\u0641\u064a', '\u00e0')} ${formatTimeInZone(pendingTargetIso, lang, timeZone)}` : ''}?</p><div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => { setShowMoveConfirm(null); setKeyboardMove(null) }}>{tx('Cancel', 'إلغاء', 'Annuler')}</Button><Button onClick={() => void confirmMove()} disabled={pendingMoveIsPast}>{tx('Confirm', 'تأكيد', 'Confirmer')}</Button></div></section></div>}
    {selectedDayKey && <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedDayKey(null) }}><section role="dialog" aria-modal="true" aria-labelledby="calendar-day-title" className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-border bg-card p-5 shadow-xl sm:rounded-2xl"><div className="mb-4 flex items-center justify-between gap-3"><h3 id="calendar-day-title" className="font-heading text-lg font-semibold">{displayDate(selectedDayKey, { dateStyle: 'full' })}</h3>{!isPastDate(selectedDayKey, todayKey) && <Link href={`/dashboard/post-generator?scheduledFor=${encodeURIComponent(defaultPostDateTime(selectedDayKey))}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"><Plus className="size-4" />{tx('New Post', '\u0645\u0646\u0634\u0648\u0631 \u062c\u062f\u064a\u062f', 'Nouveau post')}</Link>}<Button variant="ghost" size="icon" aria-label={tx('Close day view', 'إغلاق عرض اليوم', 'Fermer la journée')} onClick={() => setSelectedDayKey(null)}><X className="size-4" /></Button></div>{(dayMap[selectedDayKey] || []).length === 0 ? <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{noItemsMessage}</p> : <div className="grid gap-2">{(dayMap[selectedDayKey] || []).map((item) => <button key={item.id} type="button" onClick={() => { setSelectedDayKey(null); setSelectedItem(item) }} className="min-h-11 rounded-lg border border-border p-2 text-start hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className="font-medium">{item.title}</span><span className="ms-2 text-xs text-muted-foreground">{item.scheduled_for ? formatTimeInZone(item.scheduled_for, lang, timeZone) : t('form.calendar.noTime')} · {statusLabel(item)}</span></button>)}</div>}</section></div>}

  </div>
}

function fetchWarning(warning: string, title: string) {
  if (!warning) return null
  return <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm"><span aria-hidden="true">!</span><div><p className="font-semibold text-amber-700 dark:text-amber-400">{title}</p><p className="mt-0.5 text-amber-700/80 dark:text-amber-300/80">{warning}</p></div></div>
}
