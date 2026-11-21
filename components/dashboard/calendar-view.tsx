'use client'

import * as React from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Info,
  Plus,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useApp } from '@/components/providers'
import { formatDate, formatDateTime } from '@/lib/format'
import { resolveApiError, resolveApiWarning } from '@/lib/resolve-api-message'
import type { TranslationKey } from '@/lib/i18n'

const Facebook = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
)

const Instagram = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
)

type CalendarItem = {
  id: string
  title: string
  content: string
  platform: string
  scheduled_for: string | null
  status: 'draft' | 'scheduled' | 'published' | 'failed'
  created_at: string
}

const platformIcons: Record<string, React.ReactNode> = {
  instagram: <Instagram className="size-3.5" />,
  facebook: <Facebook className="size-3.5" />,
  whatsapp_status: (
    <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.785 7.919A9.904 9.904 0 0 1 12 21.75c-5.385 0-9.75-4.365-9.75-9.75S6.615 2.25 12 2.25s9.75 4.365 9.75 9.75a9.887 9.887 0 0 1-2.602 6.71m0 0L21 21m-3.15-3.15L21 21" />
    </svg>
  ),
}

const platformLabels: Record<string, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  whatsapp_status: 'WhatsApp',
}

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground border-border',
  scheduled: 'bg-primary/10 text-primary border-primary/20',
  published: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
  failed: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
}

const statusLabelKeys: Record<string, TranslationKey> = {
  draft: 'form.calendar.status.draft',
  scheduled: 'form.calendar.status.scheduled',
  published: 'form.calendar.status.published',
  failed: 'form.calendar.status.failed',
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

function formatDateKey(dateStr: string | null) {
  if (!dateStr) return null
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return null
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function toLocalDateTimeValue(dateStr: string | null, fallback: string) {
  if (!dateStr) return fallback
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return fallback
  const localDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  const localTime = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  return `${localDate}T${localTime}`
}

export function CalendarView() {
  const { t, lang } = useApp()
  const today = new Date()
  const [currentYear, setCurrentYear] = React.useState(today.getUTCFullYear())
  const [currentMonth, setCurrentMonth] = React.useState(today.getUTCMonth())
  const [todayKey, setTodayKey] = React.useState('')
  const [calendarReady, setCalendarReady] = React.useState(false)
  const [items, setItems] = React.useState<CalendarItem[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [selectedDateKey, setSelectedDateKey] = React.useState<string | null>(null)
  const [warning, setWarning] = React.useState('')
  const [fetchError, setFetchError] = React.useState('')
  const [isSaving, setIsSaving] = React.useState<string | null>(null)

  const fetchItems = React.useCallback(async () => {
    setIsLoading(true)
    setFetchError('')
    try {
      const monthStr = String(currentMonth + 1).padStart(2, '0')
      const timezoneOffset = new Date().getTimezoneOffset()
      const response = await fetch(`/api/calendar?year=${currentYear}&month=${monthStr}&timezoneOffset=${timezoneOffset}`)
      const data = await response.json()
      if (response.status === 401) {
        window.location.href = '/login?next=/dashboard/calendar'
        return
      }
      if (response.ok) {
        setItems(data.items || [])
        setWarning(resolveApiWarning(data, t) ?? '')
      } else {
        const message = resolveApiError(data, t) || t('form.calendar.error.loadFailed')
        setFetchError(message)
        toast.error(message)
      }
    } catch {
      const message = t('form.calendar.error.loadFailed')
      setFetchError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }, [currentYear, currentMonth, t])

  React.useEffect(() => {
    const localToday = new Date()
    setCurrentYear(localToday.getFullYear())
    setCurrentMonth(localToday.getMonth())
    setTodayKey(`${localToday.getFullYear()}-${String(localToday.getMonth() + 1).padStart(2, '0')}-${String(localToday.getDate()).padStart(2, '0')}`)
    setCalendarReady(true)
  }, [])

  React.useEffect(() => {
    if (!calendarReady) return
    fetchItems()
  }, [calendarReady, fetchItems])

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear((y) => y - 1)
    } else {
      setCurrentMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear((y) => y + 1)
    } else {
      setCurrentMonth((m) => m + 1)
    }
  }

  const handleReschedule = async (id: string, dateTime: string) => {
    if (!dateTime) return
    setIsSaving(id)
    try {
      const response = await fetch(`/api/calendar/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scheduledFor: new Date(dateTime).toISOString(),
          status: 'scheduled',
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setItems((prev) => prev.map((item) => (item.id === id ? data.item : item)))
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsSaving(null)
    }
  }

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/calendar/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (response.ok) {
        const data = await response.json()
        setItems((prev) => prev.map((item) => (item.id === id ? data.item : item)))
      }
    } catch (e) {
      console.error(e)
    }
  }

  // Build calendar grid
  const daysInMonth = getDaysInMonth(currentYear, currentMonth)
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth)
  const monthName = formatDate(new Date(currentYear, currentMonth, 1), lang, {
    month: 'long',
    year: 'numeric',
  })

  const weekDays = Array.from({ length: 7 }, (_, i) =>
    formatDate(new Date(2024, 0, 7 + i), lang, { weekday: 'short' }),
  )

  const itemMap = React.useMemo(() => {
    const map: Record<string, CalendarItem[]> = {}
    for (const item of items) {
      const key = formatDateKey(item.scheduled_for)
      if (key) {
        if (!map[key]) map[key] = []
        map[key].push(item)
      }
    }
    return map
  }, [items])

  const calendarDays: Array<{ day: number; dateKey: string | null; items: CalendarItem[] }> = []

  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    calendarDays.push({ day: 0, dateKey: null, items: [] })
  }

  // Days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    calendarDays.push({ day, dateKey, items: itemMap[dateKey] || [] })
  }

  // Fill remaining cells to complete the grid (6 rows = 42 cells)
  while (calendarDays.length < 42) {
    calendarDays.push({ day: 0, dateKey: null, items: [] })
  }

  const selectedItems = selectedDateKey ? itemMap[selectedDateKey] || [] : []
  const now = Date.now()

  return (
    <div className="grid gap-6">
      {fetchError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {fetchError}
        </div>
      )}
      {/* Warning */}
      {warning && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          <span className="text-lg leading-none mt-0.5">⚠️</span>
          <div>
            <p className="font-semibold text-amber-700 dark:text-amber-400">{t('form.calendar.demoMode')}</p>
            <p className="mt-0.5 text-amber-600/80 dark:text-amber-300/70">{warning}</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={handlePrevMonth}
            className="flex size-9 items-center justify-center rounded-xl border border-border hover:bg-muted transition-all"
          >
            <ChevronLeft className="size-4" />
          </button>
          <h2 className="font-heading text-xl font-bold text-foreground min-w-[200px] text-center">
            {monthName}
          </h2>
          <button
            onClick={handleNextMonth}
            className="flex size-9 items-center justify-center rounded-xl border border-border hover:bg-muted transition-all"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <a
          href="/dashboard/post-generator"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md"
        >
          <Plus className="size-4" />
          {t('form.calendar.newPost')}
        </a>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 p-3 text-xs text-muted-foreground">
        <Info className="size-4 text-primary" />
        {t('form.calendar.planningHint')}
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl border border-border/50 bg-card shadow-sm overflow-hidden">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 border-b border-border/50">
          {weekDays.map((day) => (
            <div
              key={day}
              className="py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar cells */}
        <div className="grid grid-cols-7">
          {calendarDays.map((cell, index) => {
            const isToday = cell.dateKey === todayKey
            return (
              <div
                key={index}
                className={cn(
                  'min-h-[120px] border-b border-r border-border/30 p-2 transition-colors',
                  cell.day === 0 && 'bg-muted/20',
                  isToday && 'bg-primary/5',
                )}
              >
                {cell.day > 0 && (
                  <>
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={cn(
                          'text-sm font-medium',
                          isToday
                            ? 'flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs'
                            : 'text-foreground',
                        )}
                      >
                        {cell.day}
                      </span>
                      {cell.items.length > 0 && (
                        <span className="text-[10px] font-medium text-muted-foreground">
                          {t('form.calendar.itemsCount', { count: String(cell.items.length) })}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      {cell.items.map((item) => (
                        <div
                          key={item.id}
                          className={cn(
                            'group relative rounded-lg border px-2 py-1.5 cursor-pointer transition-all hover:shadow-sm',
                            item.status === 'published'
                              ? 'border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10'
                              : item.status === 'scheduled'
                                ? 'border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10'
                                : item.status === 'failed'
                                  ? 'border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10'
                                : 'border-border/50 bg-muted/30 hover:bg-muted/50',
                          )}
                          onClick={() => setSelectedDateKey(cell.dateKey)}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-muted-foreground">
                              {platformIcons[item.platform] || platformIcons.whatsapp_status}
                            </span>
                            <span className="text-[11px] font-medium text-foreground truncate leading-tight">
                              {item.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            {item.status === 'scheduled' &&
                            item.scheduled_for &&
                            new Date(item.scheduled_for).getTime() < now ? (
                              <span className="inline-flex rounded px-1 py-0.5 text-[9px] font-semibold uppercase bg-amber-500/10 text-amber-700 dark:text-amber-400">
                                {t('form.calendar.pastDue')}
                              </span>
                            ) : (
                              <span
                                className={cn(
                                  'inline-flex rounded px-1 py-0.5 text-[9px] font-semibold uppercase',
                                  statusColors[item.status],
                                )}
                              >
                                {t(statusLabelKeys[item.status])}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                      {cell.dateKey && (
                        <a
                          href={`/dashboard/post-generator?scheduledFor=${encodeURIComponent(`${cell.dateKey}T10:00`)}`}
                          className="mt-1 inline-flex h-6 items-center justify-center rounded-md border border-dashed border-primary/30 bg-primary/5 text-[10px] font-medium text-primary transition hover:bg-primary/10"
                        >
                          <Plus className="size-3" />
                          {t('form.calendar.schedulePost')}
                        </a>
                      )}
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {selectedDateKey && (
        <div className="fixed inset-0 z-50 bg-background/70 p-4 backdrop-blur-sm">
          <div className="mx-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-heading text-lg font-semibold">
                  {t('form.calendar.scheduledFor', { date: selectedDateKey })}
                </h3>
                <p className="text-xs text-muted-foreground">{t('form.calendar.clickToManage')}</p>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => setSelectedDateKey(null)}>
                <X className="size-4" />
              </Button>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              <a
                href={`/dashboard/post-generator?scheduledFor=${encodeURIComponent(`${selectedDateKey}T10:00`)}`}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground"
              >
                <Plus className="size-3.5" />
                {t('form.calendar.scheduleNewPost')}
              </a>
            </div>
            {selectedItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                {t('form.calendar.noPostsDay')}
              </div>
            ) : (
              <div className="space-y-3">
                {selectedItems.map((item) => {
                  const isPastDue =
                    item.status === 'scheduled' &&
                    item.scheduled_for &&
                    new Date(item.scheduled_for).getTime() < now
                  return (
                    <div key={item.id} className="rounded-xl border border-border/60 bg-background p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="text-primary">
                            {platformIcons[item.platform] || platformIcons.whatsapp_status}
                          </span>
                          <p className="truncate text-sm font-medium">{item.title}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {isPastDue && (
                            <Badge variant="outline" className="border-amber-500/30 text-amber-700 dark:text-amber-400">
                              <CircleAlert className="size-3" />
                              {t('form.calendar.pastDue')}
                            </Badge>
                          )}
                          <Badge variant="outline" className={statusColors[item.status]}>
                            {t(statusLabelKeys[item.status])}
                          </Badge>
                        </div>
                      </div>
                      <p className="line-clamp-2 text-xs text-muted-foreground">{item.content}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">
                          <Clock3 className="size-3.5" />
                          {item.scheduled_for
                            ? formatDateTime(item.scheduled_for, lang)
                            : t('form.calendar.noTime')}
                        </div>
                        <input
                          type="datetime-local"
                          defaultValue={
                            item.scheduled_for
                              ? toLocalDateTimeValue(item.scheduled_for, `${selectedDateKey}T10:00`)
                              : `${selectedDateKey}T10:00`
                          }
                          className="h-8 rounded-md border border-border bg-background px-2 text-xs"
                          onChange={(e) => {
                            const value = e.target.value
                            if (value) {
                              handleReschedule(item.id, value)
                            }
                          }}
                        />
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => handleStatusChange(item.id, 'published')}
                        >
                          {t('form.calendar.markPublished')}
                        </Button>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => handleStatusChange(item.id, 'failed')}
                        >
                          {t('form.calendar.markFailed')}
                        </Button>
                        {isSaving === item.id && (
                          <span className="text-xs text-primary">{t('form.calendar.saving')}</span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
