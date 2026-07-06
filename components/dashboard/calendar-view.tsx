'use client'

import * as React from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit2,
  MoreHorizontal,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'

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
  scheduled_date: string | null
  status: 'draft' | 'scheduled' | 'published'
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
  draft: 'bg-muted text-muted-foreground',
  scheduled: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
  published: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
}

const statusLabels: Record<string, string> = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  published: 'Published',
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

function formatDateKey(dateStr: string | null) {
  if (!dateStr) return null
  return new Date(dateStr).toISOString().split('T')[0]
}

export function CalendarView() {
  const today = new Date()
  const [currentYear, setCurrentYear] = React.useState(today.getFullYear())
  const [currentMonth, setCurrentMonth] = React.useState(today.getMonth())
  const [items, setItems] = React.useState<CalendarItem[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isAddOpen, setIsAddOpen] = React.useState(false)
  const [isEditOpen, setIsEditOpen] = React.useState(false)
  const [selectedItem, setSelectedItem] = React.useState<CalendarItem | null>(null)
  const [warning, setWarning] = React.useState('')

  // Form states
  const [formTitle, setFormTitle] = React.useState('')
  const [formContent, setFormContent] = React.useState('')
  const [formPlatform, setFormPlatform] = React.useState('instagram')
  const [formDate, setFormDate] = React.useState('')
  const [formStatus, setFormStatus] = React.useState<'draft' | 'scheduled' | 'published'>('draft')
  const [isSaving, setIsSaving] = React.useState(false)

  const fetchItems = React.useCallback(async () => {
    setIsLoading(true)
    try {
      const monthStr = String(currentMonth + 1).padStart(2, '0')
      const response = await fetch(`/api/calendar?year=${currentYear}&month=${monthStr}`)
      const data = await response.json()
      if (response.ok) {
        setItems(data.items || [])
        setWarning(data.warning || '')
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [currentYear, currentMonth])

  React.useEffect(() => {
    fetchItems()
  }, [fetchItems])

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

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formTitle.trim()) return
    setIsSaving(true)

    try {
      const response = await fetch('/api/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle,
          content: formContent,
          platform: formPlatform,
          scheduledDate: formDate || null,
          status: formStatus,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setItems((prev) => [...prev, data.item])
        setIsAddOpen(false)
        resetForm()
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsSaving(false)
    }
  }

  const handleEditItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedItem || !formTitle.trim()) return
    setIsSaving(true)

    try {
      const response = await fetch(`/api/calendar/${selectedItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle,
          content: formContent,
          platform: formPlatform,
          scheduledDate: formDate || null,
          status: formStatus,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setItems((prev) => prev.map((item) => (item.id === selectedItem.id ? data.item : item)))
        setIsEditOpen(false)
        resetForm()
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Are you sure you want to delete this calendar item?')) return
    try {
      const response = await fetch(`/api/calendar/${id}`, { method: 'DELETE' })
      if (response.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id))
      }
    } catch (e) {
      console.error(e)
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

  const resetForm = () => {
    setFormTitle('')
    setFormContent('')
    setFormPlatform('instagram')
    setFormDate('')
    setFormStatus('draft')
    setSelectedItem(null)
  }

  const openEditModal = (item: CalendarItem) => {
    setSelectedItem(item)
    setFormTitle(item.title)
    setFormContent(item.content)
    setFormPlatform(item.platform)
    setFormDate(item.scheduled_date || '')
    setFormStatus(item.status)
    setIsEditOpen(true)
  }

  const openAddModal = () => {
    resetForm()
    setFormDate(new Date().toISOString().split('T')[0])
    setIsAddOpen(true)
  }

  // Build calendar grid
  const daysInMonth = getDaysInMonth(currentYear, currentMonth)
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth)
  const monthName = new Date(currentYear, currentMonth).toLocaleString('en-US', { month: 'long', year: 'numeric' })

  const itemMap = React.useMemo(() => {
    const map: Record<string, CalendarItem[]> = {}
    for (const item of items) {
      const key = formatDateKey(item.scheduled_date)
      if (key) {
        if (!map[key]) map[key] = []
        map[key].push(item)
      }
    }
    return map
  }, [items])

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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

  const todayKey = new Date().toISOString().split('T')[0]

  return (
    <div className="grid gap-6">
      {/* Warning */}
      {warning && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          <span className="text-lg leading-none mt-0.5">⚠️</span>
          <div>
            <p className="font-semibold text-amber-700 dark:text-amber-400">Demo Mode</p>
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
        <button
          onClick={openAddModal}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md"
        >
          <Plus className="size-4" />
          New Post
        </button>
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
                          {cell.items.length} item{cell.items.length > 1 ? 's' : ''}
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
                                : 'border-border/50 bg-muted/30 hover:bg-muted/50',
                          )}
                          onClick={() => openEditModal(item)}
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
                            <span
                              className={cn(
                                'inline-flex rounded px-1 py-0.5 text-[9px] font-semibold uppercase',
                                statusColors[item.status],
                              )}
                            >
                              {statusLabels[item.status]}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Upcoming Items List */}
      <div className="rounded-2xl border border-border/50 bg-card shadow-sm p-5">
        <h3 className="font-heading text-lg font-semibold text-foreground mb-4">Upcoming Posts</h3>
        {items.filter((i) => i.status !== 'published').length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No upcoming posts. Click "New Post" to add one.
          </div>
        ) : (
          <div className="grid gap-3">
            {items
              .filter((i) => i.status !== 'published')
              .sort((a, b) => {
                const dateA = a.scheduled_date ? new Date(a.scheduled_date).getTime() : Infinity
                const dateB = b.scheduled_date ? new Date(b.scheduled_date).getTime() : Infinity
                return dateA - dateB
              })
              .map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 rounded-xl border border-border/50 bg-muted/20 p-4 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                    {platformIcons[item.platform] || platformIcons.whatsapp_status}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground text-sm truncate">{item.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.scheduled_date
                        ? new Date(item.scheduled_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : 'No date'}
                      {' · '}
                      <span className={cn('font-medium', statusColors[item.status])}>
                        {statusLabels[item.status]}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleStatusChange(item.id, 'published')}
                      className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-600 transition-colors"
                      title="Mark as published"
                    >
                      <Clock className="size-4" />
                    </button>
                    <button
                      onClick={() => openEditModal(item)}
                      className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="size-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Add Modal */}
      {isAddOpen && (
        <CalendarModal
          title="New Calendar Post"
          onSubmit={handleAddItem}
          onClose={() => { setIsAddOpen(false); resetForm() }}
          formTitle={formTitle}
          setFormTitle={setFormTitle}
          formContent={formContent}
          setFormContent={setFormContent}
          formPlatform={formPlatform}
          setFormPlatform={setFormPlatform}
          formDate={formDate}
          setFormDate={setFormDate}
          formStatus={formStatus}
          setFormStatus={setFormStatus}
          isSaving={isSaving}
        />
      )}

      {/* Edit Modal */}
      {isEditOpen && selectedItem && (
        <CalendarModal
          title="Edit Calendar Post"
          onSubmit={handleEditItem}
          onClose={() => { setIsEditOpen(false); resetForm() }}
          formTitle={formTitle}
          setFormTitle={setFormTitle}
          formContent={formContent}
          setFormContent={setFormContent}
          formPlatform={formPlatform}
          setFormPlatform={setFormPlatform}
          formDate={formDate}
          setFormDate={setFormDate}
          formStatus={formStatus}
          setFormStatus={setFormStatus}
          isSaving={isSaving}
          onDelete={() => handleDeleteItem(selectedItem.id)}
        />
      )}
    </div>
  )
}

function CalendarModal({
  title,
  onSubmit,
  onClose,
  formTitle,
  setFormTitle,
  formContent,
  setFormContent,
  formPlatform,
  setFormPlatform,
  formDate,
  setFormDate,
  formStatus,
  setFormStatus,
  isSaving,
  onDelete,
}: {
  title: string
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
  formTitle: string
  setFormTitle: (v: string) => void
  formContent: string
  setFormContent: (v: string) => void
  formPlatform: string
  setFormPlatform: (v: string) => void
  formDate: string
  setFormDate: (v: string) => void
  formStatus: string
  setFormStatus: (v: 'draft' | 'scheduled' | 'published') => void
  isSaving: boolean
  onDelete?: () => void
}) {
  const platforms = [
    { value: 'instagram', label: 'Instagram' },
    { value: 'facebook', label: 'Facebook' },
    { value: 'whatsapp_status', label: 'WhatsApp Status' },
  ]

  const statuses = [
    { value: 'draft', label: 'Draft' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'published', label: 'Published' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-2xl border border-border/50 bg-card p-6 shadow-lg relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground"
        >
          <X className="size-5" />
        </button>
        <h3 className="font-heading font-bold text-lg text-foreground mb-4">{title}</h3>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-2">
            <label className="text-sm font-medium text-foreground">Title <span className="text-destructive">*</span></label>
            <input
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g., Ramadan Sale Announcement"
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
            />
          </div>

          <div className="grid gap-2">
            <label className="text-sm font-medium text-foreground">Content</label>
            <textarea
              value={formContent}
              onChange={(e) => setFormContent(e.target.value)}
              placeholder="Paste your AI-generated post content here..."
              className="min-h-24 w-full resize-none rounded-xl border border-border bg-background p-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground">Platform</label>
              <select
                value={formPlatform}
                onChange={(e) => setFormPlatform(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
              >
                {platforms.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground">Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as 'draft' | 'scheduled' | 'published')}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
              >
                {statuses.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-2">
            <label className="text-sm font-medium text-foreground">Scheduled Date</label>
            <input
              type="date"
              value={formDate}
              onChange={(e) => setFormDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
            />
          </div>

          <div className="flex gap-2 justify-end pt-3">
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="h-10 rounded-xl px-4 text-sm font-medium border border-destructive/30 text-destructive hover:bg-destructive/10 transition-all mr-auto"
              >
                Delete
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl px-4 text-sm font-medium border border-border hover:bg-muted text-muted-foreground transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !formTitle.trim()}
              className="h-10 rounded-xl bg-primary text-primary-foreground px-5 text-sm font-medium shadow-sm transition-all hover:bg-primary/95 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
