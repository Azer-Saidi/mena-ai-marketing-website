'use client'

import * as React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import {
  Search,
  Filter,
  Trash2,
  Edit2,
  Calendar,
  MessageSquare,
  User,
  Plus,
  X,
  Check,
  Copy,
  FolderMinus,
  MessageCircle,
  Hash,
  ArrowLeft,
  Send,
  Sparkles,
  AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useApp } from '@/components/providers'
import { formatDate, formatDateTime } from '@/lib/format'
import { resolveApiError, resolveApiWarning } from '@/lib/resolve-api-message'
import type { Lang, TranslationKey } from '@/lib/i18n'
import { canApproveInboxReply, canCopyInboxReply, shouldDeleteTestData, shouldShowConversation, updateInboxQuery } from '@/lib/inbox/rules.mjs'

type Conversation = {
  id: string
  customer_name: string
  customer_handle?: string | null
  customer_message: string
  ai_reply: string | null
  channel: string
  channel_sent_via?: string | null
  source?: 'live' | 'test' | 'manual'
  reply_status?: 'generated' | 'needs_review' | 'approved' | 'sent'
  reply_language?: string | null
  reply_tone?: string | null
  reply_sources?: Array<Record<string, unknown>> | null
  reply_warnings?: Record<string, boolean> | null
  draft_claims?: Array<{
    id: string
    claim_text: string
    claim_type: string
    claim_status: 'sourced' | 'unsourced' | 'stale' | 'expired'
    asserted_value?: string | null
    value_check_status?: 'verified' | 'mismatch' | 'manual_review' | 'not_applicable' | 'pending'
    source_table: string
    source_id: string
  }> | null
  claims_confirmed?: boolean
  claims_confirmed_at?: string | null
  approved_at?: string | null
  sent_at?: string | null
  sent_by?: string | null
  privacy_mode?: boolean
  expired_offer_warning?: string | null
  expired_offer?: { name: string; end_date: string } | null
  tags: string[]
  created_at: string
}

const channelOptions: { id: string; labelKey: TranslationKey }[] = [
  { id: 'all', labelKey: 'form.inbox.channel.all' },
  { id: 'manual', labelKey: 'form.inbox.channel.manual' },
  { id: 'whatsapp', labelKey: 'form.inbox.channel.whatsapp' },
  { id: 'instagram', labelKey: 'form.inbox.channel.instagram' },
  { id: 'facebook', labelKey: 'form.inbox.channel.facebook' },
  { id: 'messenger', labelKey: 'form.inbox.channel.messenger' },
  { id: 'email', labelKey: 'form.inbox.channel.email' },
]

function claimEvidence(claim: NonNullable<Conversation['draft_claims']>[number], sources: Array<Record<string, unknown>>, lang: Lang) {
  const source = sources.find((item) => item.source_table === claim.source_table && item.source_id === claim.source_id)
  if (!source) return 'No matching source snapshot'
  if (claim.source_table === 'products') {
    const details = [source.price != null ? `${source.price} ${String(source.currency || '')}`.trim() : null,
      source.stock_count != null ? `stock ${source.stock_count}` : null].filter(Boolean)
    return [String(source.name || 'Product'), ...details].join(' · ')
  }
  if (claim.source_table === 'approved_offers') {
    return [String(source.name || 'Offer'), source.discount ? String(source.discount) : null,
      source.end_date ? `ends ${formatDate(String(source.end_date), lang)}` : null].filter(Boolean).join(' · ')
  }
  return String(source.name || 'Business profile')
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'sent') return <Send className="size-3.5" aria-hidden="true" />
  if (status === 'approved') return <Check className="size-3.5" aria-hidden="true" />
  if (status === 'needs_review') return <AlertTriangle className="size-3.5" aria-hidden="true" />
  return <MessageSquare className="size-3.5" aria-hidden="true" />
}

export function InboxView({ initialFilter }: { initialFilter?: string }) {
  const { t, lang } = useApp()
  const router = useRouter()
  const pathname = usePathname()
  const [conversations, setConversations] = React.useState<Conversation[]>([])
  const [availableChannels, setAvailableChannels] = React.useState<string[]>([])
  const [testCount, setTestCount] = React.useState(0)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [selectedChannel, setSelectedChannel] = React.useState('all')
  const [statusFilter, setStatusFilter] = React.useState('all')
  const [showTestData, setShowTestData] = React.useState(false)
  const [showMobileDetail, setShowMobileDetail] = React.useState(false)
  const [sentChannel, setSentChannel] = React.useState('manual')
  const [retentionDays, setRetentionDays] = React.useState<number | null>(null)
  const [onlyWithoutReply, setOnlyWithoutReply] = React.useState(initialFilter === 'no-reply')
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)
  const [warning, setWarning] = React.useState('')
  const [fetchError, setFetchError] = React.useState('')

  // Modals / Editing States
  const [isAddOpen, setIsAddOpen] = React.useState(false)
  const [isEditOpen, setIsEditOpen] = React.useState(false)
  const [newCustomerName, setNewCustomerName] = React.useState('')
  const [newCustomerHandle, setNewCustomerHandle] = React.useState('')
  const [newSource, setNewSource] = React.useState<'manual' | 'test'>('manual')
  const [newCustomerMessage, setNewCustomerMessage] = React.useState('')
  const [newAiReply, setNewAiReply] = React.useState('')
  const [newChannel, setNewChannel] = React.useState('manual')
  const [newTags, setNewTags] = React.useState('')

  const [copiedMessage, setCopiedMessage] = React.useState(false)
  const [copiedReply, setCopiedReply] = React.useState(false)
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const returnFocusRef = React.useRef<HTMLElement | null>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const detailRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const request = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search)
      const channel = params.get('channel')
      const status = params.get('status')
      const query = params.get('q')
      const testData = params.get('showTest') === 'true'
      if (channel) setSelectedChannel(channel)
      if (status) setStatusFilter(status)
      if (query) setSearchQuery(query)
      if (testData) setShowTestData(true)
    }, 0)
    return () => window.clearTimeout(request)
  }, [])

  const fetchConversations = React.useCallback(async () => {
    setIsLoading(true)
    setFetchError('')
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.append('q', searchQuery)
      if (selectedChannel && selectedChannel !== 'all') params.append('channel', selectedChannel)
      if (showTestData) params.set('showTest', 'true')

      const response = await fetch(`/api/conversations?${params.toString()}`)
      const data = await response.json()
      if (response.ok) {
        const nextConversations: Conversation[] = data.conversations || []
        setAvailableChannels(Array.isArray(data.availableChannels) ? data.availableChannels : [...new Set(nextConversations.map((item) => item.channel))])
        if (typeof data.testCount === 'number') setTestCount(data.testCount)
        if (typeof data.retentionDays === 'number') setRetentionDays(data.retentionDays)
        const nextVisible = onlyWithoutReply
          ? nextConversations.filter((conversation) => !conversation.ai_reply?.trim())
          : nextConversations
        setConversations(nextConversations)
        setWarning(resolveApiWarning(data, t) ?? '')
        setSelectedId((currentId) => nextVisible.some((conversation) => conversation.id === currentId)
          ? currentId
          : nextVisible[0]?.id ?? null)
      } else {
        const message = resolveApiError(data, t) || t('form.inbox.error.loadFailed')
        setFetchError(message)
        toast.error(message)
      }
    } catch {
      const message = t('form.inbox.error.loadFailed')
      setFetchError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }, [searchQuery, selectedChannel, onlyWithoutReply, showTestData, t])

  React.useEffect(() => {
    const request = window.setTimeout(() => {
      void fetchConversations()
    }, 0)
    return () => window.clearTimeout(request)
  }, [fetchConversations])

  React.useEffect(() => {
    if (!isAddOpen && !isEditOpen) return
    const dialog = dialogRef.current
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    ) ?? []).filter((item) => item.offsetParent !== null)
    dialog?.querySelector<HTMLElement>('[data-dialog-initial-focus]')?.focus()
    if (!dialog?.querySelector('[data-dialog-initial-focus]')) focusable()[0]?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAddOpen(false)
        setIsEditOpen(false)
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) return
      if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault()
        items.at(-1)?.focus()
      } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
        event.preventDefault()
        items[0].focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus()
    }
  }, [isAddOpen, isEditOpen])

  const visibleConversations = conversations.filter((conversation) => {
    if (!shouldShowConversation(conversation.source, showTestData)) return false
    if (onlyWithoutReply && conversation.ai_reply?.trim()) return false
    const state = statusFor(conversation)
    if (statusFilter !== 'all' && statusFilter !== state) return false
    return true
  })
  const selectedConversation = visibleConversations.find((c) => c.id === selectedId) ?? visibleConversations[0]
  const dateGroup = (value: string) => {
    const date = new Date(value)
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1)
    const day = new Date(date); day.setHours(0, 0, 0, 0)
    if (day.getTime() === today.getTime()) return lang === 'ar' ? 'اليوم' : lang === 'fr' ? "Aujourd’hui" : 'Today'
    if (day.getTime() === yesterday.getTime()) return lang === 'ar' ? 'أمس' : lang === 'fr' ? 'Hier' : 'Yesterday'
    return formatDate(date, lang, { dateStyle: 'medium' })
  }
  const groupedConversations = visibleConversations.reduce<Array<{ heading: string; items: Conversation[] }>>((groups, item) => {
    const heading = dateGroup(item.created_at)
    const last = groups.at(-1)
    if (last?.heading === heading) last.items.push(item)
    else groups.push({ heading, items: [item] })
    return groups
  }, [])

  const toggleReplyFilter = () => {
    const nextFilter = !onlyWithoutReply
    const nextVisible = nextFilter
      ? conversations.filter((conversation) => !conversation.ai_reply?.trim())
      : conversations
    setOnlyWithoutReply(nextFilter)
    setSelectedId(nextVisible[0]?.id ?? null)
    updateQuery({ filter: nextFilter ? 'no-reply' : null })
  }

  function updateQuery(values: Record<string, string | null>) {
    const query = updateInboxQuery(typeof window === 'undefined' ? '' : window.location.search, values)
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  function setChannelFilter(channel: string) { setSelectedChannel(channel); updateQuery({ channel: channel === 'all' ? null : channel }) }
  function setStatusFilterInUrl(status: string) { setStatusFilter(status); updateQuery({ status: status === 'all' ? null : status }) }

  function statusFor(conversation: Conversation) {
    if (!conversation.ai_reply?.trim()) return 'new'
    if (conversation.reply_status === 'sent') return 'sent'
    if (conversation.reply_status === 'approved') return 'approved'
    if (conversation.reply_status === 'needs_review' || (conversation.reply_warnings && Object.values(conversation.reply_warnings).some(Boolean) && !conversation.claims_confirmed)) return 'needs_review'
    return 'needs_review'
  }

  function statusLabel(status: string) {
    const keys: Record<string, TranslationKey> = { new: 'form.inbox.status.new', needs_review: 'form.inbox.status.review', approved: 'form.inbox.status.approved', sent: 'form.inbox.status.sent', replied: 'form.inbox.status.replied' }
    return t(keys[status] || 'form.inbox.status.new')
  }

  function channelLabel(channel: string) {
    const keys: Record<string, TranslationKey> = { manual: 'form.inbox.channel.manual', whatsapp: 'form.inbox.channel.whatsapp', instagram: 'form.inbox.channel.instagram', facebook: 'form.inbox.channel.facebook', messenger: 'form.inbox.channel.messenger', email: 'form.inbox.channel.email' }
    return t(keys[channel] || 'form.inbox.channel.manual')
  }

  async function replyAction(conversation: Conversation, action: 'approve' | 'claims-confirm' | 'mark-sent') {
    const body = { action, ...(action === 'approve' ? { claimsReviewed: conversation.claims_confirmed === true } : {}), ...(action === 'mark-sent' ? { channel: sentChannel } : {}) }
    try {
      const response = await fetch(`/api/conversations/${conversation.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not update this reply.')
      setConversations((current) => current.map((item) => item.id === conversation.id ? data.conversation : item))
      toast.success(action === 'approve' ? t('form.inbox.replyApprovedToast') : action === 'mark-sent' ? t('form.inbox.sentToast') : t('form.inbox.claimsConfirmedToast'))
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : 'Could not update this reply.') }
  }

  async function deleteTestData() {
    if (!confirm(t('form.inbox.deleteTestConfirm'))) return
    if (!shouldDeleteTestData(true, testCount)) return
    try {
      const response = await fetch('/api/conversations?source=test', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: true }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not delete test conversations.')
      setConversations((current) => current.filter((item) => item.source !== 'test'))
      setTestCount(0)
      toast.success(`Deleted ${data.deleted || 0} test conversations.`)
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : 'Could not delete test conversations.') }
  }

  // Actions
  const handleAddConversation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCustomerMessage.trim()) return
    setIsSaving(true)
    setFetchError('')

    try {
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: newCustomerName.trim(),
          customerHandle: newCustomerHandle,
          customerMessage: newCustomerMessage,
          aiReply: newAiReply,
          channel: newChannel,
          source: newSource,
          tags: newTags ? newTags.split(',').map((t) => t.trim()) : [],
        }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(resolveApiError(data, t) || t('form.inbox.error.saveFailed'))
      setConversations((prev) => [data.conversation, ...prev])
      setSelectedId(data.conversation.id)
      setIsAddOpen(false)
      setNewCustomerName('')
      setNewCustomerHandle('')
      setNewSource('manual')
      setNewCustomerMessage('')
      setNewAiReply('')
      setNewChannel('manual')
      setNewTags('')
      toast.success(t('form.inbox.saved'))
    } catch (error) {
      const message = error instanceof Error ? error.message : t('form.inbox.error.saveFailed')
      setFetchError(message)
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleEditConversation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedId) return
    setIsSaving(true)
    setFetchError('')

    try {
      const response = await fetch(`/api/conversations/${selectedId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'edit-conversation',
          customerName: newCustomerName,
          customerHandle: newCustomerHandle,
          customerMessage: newCustomerMessage,
          aiReply: newAiReply,
          tags: newTags ? newTags.split(',').map((t) => t.trim()) : [],
        }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(resolveApiError(data, t) || t('form.inbox.error.saveFailed'))
      setConversations((prev) =>
        prev.map((c) => (c.id === selectedId ? data.conversation : c)),
      )
      setIsEditOpen(false)
      toast.success(t('form.inbox.saved'))
    } catch (error) {
      const message = error instanceof Error ? error.message : t('form.inbox.error.saveFailed')
      setFetchError(message)
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteConversation = async (id: string) => {
    if (!confirm(t('form.inbox.deleteConfirm'))) return
    try {
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'DELETE',
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(resolveApiError(data, t) || t('form.inbox.error.deleteFailed'))
      }

      if (response.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id))
        if (selectedId === id) {
          const remaining = conversations.filter((c) => c.id !== id)
          setSelectedId(remaining.length > 0 ? remaining[0].id : null)
        }
        toast.success('Conversation deleted.')
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('form.inbox.error.deleteFailed'))
    }
  }

  const copyToClipboard = async (text: string, type: 'msg' | 'reply') => {
    try {
      await navigator.clipboard.writeText(text)
      if (type === 'msg') {
        setCopiedMessage(true)
        setTimeout(() => setCopiedMessage(false), 2000)
      } else {
        setCopiedReply(true)
        setTimeout(() => setCopiedReply(false), 2000)
      }
    } catch {
      toast.error(t('form.common.copyFailed'))
    }
  }

  const openEditModal = () => {
    if (!selectedConversation) return
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setNewCustomerName(selectedConversation.customer_name)
    setNewCustomerHandle(selectedConversation.customer_handle || '')
    setNewCustomerMessage(selectedConversation.customer_message)
    setNewAiReply(selectedConversation.ai_reply || '')
    setNewTags(selectedConversation.tags?.join(', ') || '')
    setIsEditOpen(true)
  }

  return (
    <div className="grid gap-6">
      {fetchError && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"><span>{fetchError}</span><button type="button" onClick={() => void fetchConversations()} className="min-h-11 rounded-lg border border-destructive/30 px-3 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{t('campaigns.retry')}</button></div>}
      {/* Warning Banner */}
      {warning && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/8 p-4 text-sm">
          <span className="text-lg leading-none mt-0.5">⚠️</span>
          <div>
            <p className="font-semibold text-amber-700 dark:text-amber-400">{t('form.inbox.demoTitle')}</p>
            <p className="mt-0.5 text-amber-600/80 dark:text-amber-300/70">
              {t('form.inbox.demoHint')}{' '}
              <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" className="underline font-medium hover:opacity-80">
                Supabase project
              </a>{' '}
              → SQL Editor → paste and run{' '}
              <code className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-xs">supabase/schema.sql</code>
            </p>
          </div>
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-[360px_minmax(0,1fr)] xl:gap-5">
      {/* Sidebar List */}
      <div ref={listRef} className={cn('h-[calc(100dvh-7rem)] min-h-[500px] flex-col rounded-2xl border border-border/50 bg-card shadow-sm overflow-hidden xl:flex xl:h-[680px]', showMobileDetail ? 'hidden md:flex' : 'flex')}>
        {/* Search & Actions Header */}
        <div className="p-4 border-b border-border/50 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-semibold text-foreground text-sm">{t('form.inbox.title')}</h3>
            <button
              aria-label={t('form.inbox.addConversation')} onClick={(event) => { returnFocusRef.current = event.currentTarget; setIsAddOpen(true) }}
              className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all hover:bg-primary/20 hover:scale-105"
            >
              <Plus className="size-4" />
            </button>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/60" />
            <input
              type="text"
              placeholder={t('form.inbox.search')}
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); updateQuery({ q: e.target.value || null }) }}
              className="h-10 w-full rounded-xl border border-border bg-muted/30 ps-10 pe-4 text-sm outline-none transition-all placeholder:text-muted-foreground/50 focus:border-primary focus:ring-3 focus:ring-primary/10"
            />
          </div>

          {/* Channel Tabs */}
          <div className="hidden flex-wrap gap-1.5 pb-1 lg:flex">
            {channelOptions.filter((chan) => chan.id === 'all' || availableChannels.includes(chan.id)).map((chan) => (
              <button
                key={chan.id}
                onClick={() => setChannelFilter(chan.id)}
                className={cn(
                  'min-h-9 rounded-lg px-2.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  selectedChannel === chan.id
                    ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {chan.id === 'all' ? t(chan.labelKey) : channelLabel(chan.id)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={onlyWithoutReply}
              onClick={toggleReplyFilter}
              className={cn(
                'min-h-9 rounded-lg px-2.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                onlyWithoutReply
                  ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Filter className="me-1 inline size-3.5" />
              {t('dash.home.attention.unanswered')}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 lg:hidden">
            <label className="grid gap-1 text-[11px] text-muted-foreground">{t('form.inbox.channelFilter')}<select value={selectedChannel} onChange={(event) => setChannelFilter(event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-2 text-xs text-foreground">{channelOptions.filter((channel) => channel.id === 'all' || availableChannels.includes(channel.id)).map((channel) => <option key={channel.id} value={channel.id}>{channel.id === 'all' ? t(channel.labelKey) : channelLabel(channel.id)}</option>)}</select></label>
            <label className="grid gap-1 text-[11px] text-muted-foreground">Status<select value={statusFilter} onChange={(event) => setStatusFilterInUrl(event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-2 text-xs text-foreground"><option value="all">{t('form.inbox.allStatuses')}</option>{['new', 'needs_review', 'approved', 'sent'].map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}</select></label>
          </div>
          <div className="hidden flex-wrap items-center gap-2 lg:flex">
            <span className="text-[11px] text-muted-foreground">Status:</span>
            {['all', 'new', 'needs_review', 'approved', 'sent'].map((status) => <button type="button" key={status} onClick={() => setStatusFilterInUrl(status)} aria-pressed={statusFilter === status} className={cn('min-h-9 rounded-full border px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', statusFilter === status ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background hover:bg-muted')}>{status === 'all' ? t('form.inbox.allStatuses') : statusLabel(status)}</button>)}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2">
            <label className="flex min-h-10 items-center gap-2 text-xs"><input type="checkbox" checked={showTestData} onChange={(event) => { setShowTestData(event.target.checked); updateQuery({ showTest: event.target.checked ? 'true' : null }) }} className="size-4 accent-primary" />{t('form.inbox.showTest')}</label>
            {showTestData && <button type="button" onClick={() => void deleteTestData()} className="min-h-10 rounded-lg border border-destructive/40 px-3 text-xs font-medium text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{t('form.inbox.deleteTest')}</button>}
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-none" onKeyDown={(event) => { if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return; const rows = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-inbox-row]')); const index = rows.indexOf(document.activeElement as HTMLButtonElement); const next = event.key === 'ArrowDown' ? Math.min(rows.length - 1, index + 1) : Math.max(0, index - 1); if (rows[next]) { event.preventDefault(); rows[next].focus() } }}>
          {isLoading ? (
            <div aria-label={t('form.inbox.loading')} className="grid gap-2 p-2">{Array.from({ length: 6 }, (_, index) => <div key={index} className="grid h-24 animate-pulse gap-2 rounded-xl bg-muted/50 p-3"><div className="h-3 w-2/3 rounded bg-muted"/><div className="h-3 w-full rounded bg-muted"/><div className="h-3 w-1/3 rounded bg-muted"/></div>)}</div>
          ) : visibleConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4">
              <FolderMinus className="size-8 text-muted-foreground/45 mb-2" />
              <p className="text-sm font-medium text-foreground">{conversations.length ? t('form.inbox.noMatches') : t('form.inbox.sample')}</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
                {conversations.length ? t('form.inbox.emptyHintAdjust') : t('form.inbox.sampleMessage')}
              </p>
              {conversations.length === 0 && <div className="mt-3 flex flex-wrap justify-center gap-2"><span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] text-primary">{t('form.inbox.productCatalog')}</span><span className="rounded-full bg-muted px-2 py-1 text-[10px]">{t('form.inbox.businessContext')}</span></div>}
              {conversations.length > 0 && <button type="button" onClick={() => { setChannelFilter('all'); setStatusFilterInUrl('all'); setSearchQuery(''); setOnlyWithoutReply(false); setShowTestData(false); updateQuery({ q: null, channel: null, status: null, filter: null, showTest: null }) }} className="mt-3 min-h-11 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{t('form.inbox.clearFilters')}</button>}
              {onlyWithoutReply && <button type="button" onClick={toggleReplyFilter} className="mt-3 min-h-11 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted">{t('form.inbox.showAll')}</button>}
            </div>
          ) : (
            groupedConversations.map((group) => <section key={group.heading} className="grid gap-1"><h4 className="sticky top-0 z-[1] bg-card px-2 py-1 text-[10px] font-semibold text-muted-foreground">{group.heading}</h4>{group.items.map((convo) => <button data-inbox-row key={convo.id} onClick={() => { setSelectedId(convo.id); setShowMobileDetail(true); if (window.innerWidth < 1280) window.setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0) }} className={cn('w-full rounded-xl border border-transparent p-3.5 text-start flex flex-col gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', selectedId === convo.id ? 'bg-primary/5 border-primary/20 shadow-sm' : 'hover:bg-muted/30 hover:border-border/30')}>
              <div className="flex items-center justify-between gap-2"><span className="truncate font-semibold text-sm">{convo.customer_name?.trim() || t('form.inbox.unknownCustomer')}</span><span className="shrink-0 text-[10px] text-muted-foreground">{formatDateTime(convo.created_at, lang, { timeStyle: 'short' })}</span></div>
              {convo.customer_handle && <span className="truncate text-[11px] text-muted-foreground">{convo.customer_handle}</span>}
              <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{convo.privacy_mode ? 'Message hidden by privacy mode' : convo.customer_message}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5"><span className="rounded-full bg-muted px-2 py-1 text-[10px] font-semibold">{channelLabel(convo.channel)}</span><span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold"><StatusIcon status={statusFor(convo)} />{statusLabel(statusFor(convo))}</span>{convo.source === 'live' && <span className="rounded-full border border-border px-2 py-1 text-[10px]">{t('form.inbox.source.live')}</span>}{convo.source === 'test' && <span className="rounded-full border border-amber-500/40 px-2 py-1 text-[10px]">{t('form.inbox.source.test')}</span>}</div>
            </button>)}</section>)
          )}
        </div>
      </div>

      {/* Detail Pane */}
      <div ref={detailRef} className={cn('h-[calc(100dvh-7rem)] min-h-[500px] flex-col rounded-2xl border border-border/50 bg-card shadow-sm overflow-hidden xl:flex xl:h-[680px]', showMobileDetail ? 'flex' : 'hidden md:flex xl:flex')}>
        {isLoading ? <div aria-busy="true" className="grid flex-1 content-start gap-4 p-5"><div className="h-14 animate-pulse rounded-xl bg-muted"/><div className="h-40 animate-pulse rounded-xl bg-muted"/><div className="h-32 animate-pulse rounded-xl bg-muted"/></div> : selectedConversation ? (
          <>
            {/* Detail Header */}
            <div className="sticky top-0 z-10 p-4 sm:p-5 border-b border-border/50 flex items-center justify-between bg-card/95 backdrop-blur">
              <button type="button" onClick={() => { setShowMobileDetail(false); if (window.innerWidth < 1280) listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm xl:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft className="size-4" />{t('form.inbox.back')}</button>
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-accent/20 font-bold text-primary text-sm">
                  {(selectedConversation.customer_name || 'U').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-foreground text-base">
                    {selectedConversation.customer_name}
                  </h3>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                    <Calendar className="size-3" />
                    {t('form.inbox.savedOn', {
                      date: formatDateTime(selectedConversation.created_at, lang),
                    })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={openEditModal}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  title={t('form.inbox.editDetails')}
                >
                  <Edit2 className="size-4" />Edit
                </button>
                <button
                  onClick={() => handleDeleteConversation(selectedConversation.id)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-destructive/30 px-3 text-xs font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  title={t('form.inbox.deleteLog')}
                >
                  <Trash2 className="size-4" />Delete
                </button>
              </div>
            </div>

            {/* Conversation Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-none">
              {/* Customer message block */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <User className="size-3.5" /> {t('form.inbox.customerInquiry')}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{formatDateTime(selectedConversation.created_at, lang)}</span>
                  {/* Customer messages may be copied for review; AI replies remain gated below. */}<button
                    onClick={() => copyToClipboard(selectedConversation.customer_message, 'msg')}
                    className="text-xs text-muted-foreground/60 hover:text-foreground flex items-center gap-1 transition-all"
                  >
                    {copiedMessage ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                    {copiedMessage ? t('form.common.copied') : t('form.common.copy')}
                  </button>
                </div>
                <div className="bg-muted/30 rounded-2xl border border-border/40 p-4">
                  <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                    {selectedConversation.privacy_mode ? (lang === 'ar' ? 'الرسالة مخفية بسبب وضع الخصوصية' : lang === 'fr' ? 'Message masqué par le mode confidentialité' : 'Message hidden by privacy mode') : selectedConversation.customer_message}
                  </p>
                </div>
              </div>

              {/* AI reply block */}
              {selectedConversation.ai_reply ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="size-3.5" />{t('form.inbox.aiGenerated')} · {t('form.inbox.aiResponse')}
                    </span>
                    <button
                      onClick={() => copyToClipboard(selectedConversation.ai_reply!, 'reply')}
                      disabled={!canCopyInboxReply(selectedConversation.reply_status)}
                      title={!canCopyInboxReply(selectedConversation.reply_status) ? t('form.inbox.copyBeforeApprove') : t('form.inbox.copyApproved')}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium transition-all hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {copiedReply ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                      {copiedReply ? t('form.common.copied') : t('form.inbox.copyApproved')}
                    </button>
                  </div>
                  <div className="bg-primary/5 rounded-2xl border border-primary/10 p-4">
                    <p
                      className={cn('text-sm leading-relaxed text-foreground whitespace-pre-wrap', /[\u0600-\u06ff]/u.test(selectedConversation.ai_reply) && 'font-arabic')}
                      dir={selectedConversation.reply_language?.startsWith('ar') || selectedConversation.reply_language === 'darija-ar' || /[\u0600-\u06ff]/u.test(selectedConversation.ai_reply) ? 'rtl' : 'auto'}
                    >
                      {selectedConversation.ai_reply}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs"><span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1"><StatusIcon status={statusFor(selectedConversation)} />{statusLabel(statusFor(selectedConversation))}</span>{selectedConversation.reply_language && <span className="rounded-full bg-muted px-2.5 py-1">{selectedConversation.reply_language}</span>}{selectedConversation.reply_tone && <span className="rounded-full bg-muted px-2.5 py-1">{selectedConversation.reply_tone}</span>}</div>
                  {!!selectedConversation.draft_claims?.length && <section aria-label="Claim checks and evidence" className="space-y-2 rounded-xl border border-border bg-background/70 p-3"><h4 className="text-xs font-semibold">Claim checks and evidence</h4>{selectedConversation.draft_claims.map((claim) => <div key={claim.id} className="rounded-lg border border-border/70 p-2.5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{claim.claim_type}</span><div className="flex flex-wrap gap-1"><span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase', claim.claim_status === 'sourced' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : claim.claim_status === 'unsourced' ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300' : 'bg-red-500/10 text-red-700 dark:text-red-300')}>{claim.claim_status}</span>{claim.value_check_status && <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase', claim.value_check_status === 'verified' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : claim.value_check_status === 'mismatch' ? 'bg-red-500/10 text-red-700 dark:text-red-300' : 'bg-amber-500/10 text-amber-700 dark:text-amber-300')}>value: {claim.value_check_status}</span>}</div></div><p className="mt-1 text-xs leading-relaxed">{claim.claim_text}</p>{claim.asserted_value && <p className="mt-1 text-[11px] text-muted-foreground">Claimed value: {claim.asserted_value}</p>}<p className="mt-1 text-[11px] text-muted-foreground">Source: {claimEvidence(claim, selectedConversation.reply_sources || [], lang)}</p></div>)}</section>}
                  {selectedConversation.expired_offer_warning && <p role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200"><AlertTriangle className="me-1 inline size-4" />{selectedConversation.expired_offer ? t('form.inbox.expiredOfferWarning', { name: selectedConversation.expired_offer.name, date: formatDate(selectedConversation.expired_offer.end_date, lang) }) : selectedConversation.expired_offer_warning}</p>}
                  {selectedConversation.reply_warnings && Object.values(selectedConversation.reply_warnings).some(Boolean) && <div role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200"><AlertTriangle className="me-1 inline size-4" />{selectedConversation.draft_claims?.some((claim) => claim.value_check_status === 'mismatch') ? 'A claimed value does not match its source. Edit or regenerate this reply before approval.' : 'Not found in your catalog. Check before sending.'}{selectedConversation.claims_confirmed && selectedConversation.claims_confirmed_at && <span className="ms-1">Confirmed {formatDateTime(selectedConversation.claims_confirmed_at, lang)}</span>}{!selectedConversation.claims_confirmed && !selectedConversation.draft_claims?.some((claim) => claim.value_check_status === 'mismatch') && <button type="button" onClick={() => void replyAction(selectedConversation, 'claims-confirm')} className="ms-2 min-h-10 rounded-md border border-amber-600/40 px-2 font-semibold underline">I checked and confirm</button>}</div>}
                  <section className="grid gap-2"><h4 className="text-xs font-semibold">{t('form.inbox.sourcesWarnings')}</h4><div className="flex flex-wrap gap-1.5">{(selectedConversation.reply_sources || []).map((source, index) => <span key={`${String(source.id || source.name || source.type)}-${index}`} className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px]">{source.type === 'product' ? t('form.inbox.productSource', { name: String(source.name || 'catalog') }) : source.type === 'offer' ? t('form.inbox.offerSource', { name: String(source.name || ''), date: source.end_date ? formatDate(String(source.end_date), lang) : '' }) : source.name === 'Owner-provided context' ? t('form.inbox.businessContext') : t('form.inbox.genericSource', { name: String(source.name || source.type || '') })}</span>)}{selectedConversation.reply_sources?.some((source) => source.type === 'product' && source.price != null) && <span className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px]">{t('form.inbox.priceCatalog')}</span>}{!selectedConversation.reply_sources?.length && <span className="text-xs text-muted-foreground">{t('form.inbox.noSources')}</span>}</div></section>
                  <div className="grid gap-2 sm:grid-cols-3"><button type="button" onClick={() => openEditModal()} className="min-h-11 rounded-lg border border-border px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Edit2 className="me-1 inline size-3.5"/>{t('form.inbox.editReply')}</button><button type="button" onClick={() => void replyAction(selectedConversation, 'approve')} disabled={selectedConversation.reply_status === 'sent' || selectedConversation.reply_status === 'approved' || selectedConversation.draft_claims?.some((claim) => claim.value_check_status === 'mismatch' || claim.claim_status === 'stale' || claim.claim_status === 'expired') || !canApproveInboxReply(selectedConversation.reply_warnings || {}, selectedConversation.claims_confirmed === true, Boolean(selectedConversation.expired_offer_warning))} className="min-h-11 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"><Check className="me-1 inline size-3.5"/>{t('form.inbox.approve')}</button><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-1"><select aria-label={t('form.inbox.markSent')} value={sentChannel} onChange={(event) => setSentChannel(event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-border bg-background px-2 text-xs">{['manual', 'whatsapp', 'instagram', 'facebook', 'messenger', 'email'].map((channel) => <option key={channel} value={channel}>{channelLabel(channel)}</option>)}</select><button type="button" onClick={() => void replyAction(selectedConversation, 'mark-sent')} disabled={selectedConversation.reply_status !== 'approved'} title={t('form.inbox.manualSendTooltip')} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"><Send className="size-3.5"/><span className="sr-only">{t('form.inbox.markSent')}</span></button></div></div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border/80 bg-muted/15 p-6 text-center">
                  <p className="text-sm text-muted-foreground font-medium">{t('form.inbox.noReplyYet')}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t('form.inbox.noReplyHint')}</p>
                </div>
              )}

              {/* Tags and channel */}
              <div className="pt-2 border-t border-border/40">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Hash className="size-3.5" /> {t('form.inbox.tagsChannels')}
                </span>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    {channelLabel(selectedConversation.channel)}
                  </span>
                  {selectedConversation.tags?.filter((tag) => tag !== 'reply_bot').map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-full bg-muted/80 px-3 py-1 text-xs font-semibold text-muted-foreground"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
              <section className="border-t border-border/40 pt-4"><h4 className="mb-2 text-xs font-semibold text-muted-foreground">{t('form.inbox.activity')}</h4><div className="grid gap-1 text-xs text-muted-foreground"><span>{t('form.inbox.savedAt', { date: formatDateTime(selectedConversation.created_at, lang) })}</span>{selectedConversation.approved_at && <span>{t('form.inbox.replyApprovedAt', { date: formatDateTime(selectedConversation.approved_at, lang) })}</span>}{selectedConversation.sent_at && <span>{t('form.inbox.markedSentAt', { date: formatDateTime(selectedConversation.sent_at, lang) })}{selectedConversation.channel_sent_via ? ` via ${channelLabel(selectedConversation.channel_sent_via)}` : ''}</span>}{retentionDays && <span>{t('form.inbox.retention', { days: String(retentionDays) })}</span>}</div></section>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
            <MessageCircle className="size-12 text-muted-foreground/40 mb-3" />
            <h4 className="font-heading font-semibold text-foreground">{t('form.inbox.selectConversation')}</h4>
            <p className="text-sm text-muted-foreground mt-1 max-w-[280px]">
              {t('form.inbox.selectConversationDesc')}
            </p>
          </div>
        )}
      </div>

      {/* Add Conversation Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200 motion-reduce:animate-none">
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="add-conversation-title" className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border/50 bg-card p-6 shadow-lg relative animate-in zoom-in-95 duration-200">
            <button
              type="button"
              aria-label={t('common.closeMenu')}
              onClick={() => setIsAddOpen(false)}
              className="absolute end-4 top-4 rounded p-2 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <X className="size-5" />
            </button>
            <h3 id="add-conversation-title" className="pe-10 font-heading font-bold text-lg text-foreground mb-4">{t('form.inbox.logConversation')}</h3>
            <form onSubmit={handleAddConversation} className="space-y-4">
              <div className="grid gap-2">
                <label htmlFor="new-customer-name" className="text-sm font-medium text-foreground">{t('form.inbox.customerName')} <span className="font-normal text-muted-foreground">({t('form.common.optional')})</span></label>
                <input
                  id="new-customer-name"
                  data-dialog-initial-focus
                  type="text"
                  placeholder={t('form.inbox.unknownCustomer')}
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                />
              </div>
              <div className="grid gap-2"><label htmlFor="new-customer-handle" className="text-sm font-medium">{t('form.inbox.handlePhone')} <span className="font-normal text-muted-foreground">(optional)</span></label><input id="new-customer-handle" value={newCustomerHandle} onChange={(event) => setNewCustomerHandle(event.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" placeholder="@handle or +216…" /></div>

              <div className="grid gap-2">
                <label htmlFor="new-customer-message" className="text-sm font-medium text-foreground">{t('form.inbox.customerMessageLabel')}</label>
                <textarea
                  id="new-customer-message"
                  required
                  value={newCustomerMessage}
                  onChange={(e) => setNewCustomerMessage(e.target.value)}
                  className="min-h-24 w-full resize-none rounded-xl border border-border bg-background p-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="new-ai-reply" className="text-sm font-medium text-foreground">{t('form.inbox.aiSavedReply')}</label>
                <textarea
                  id="new-ai-reply"
                  value={newAiReply}
                  onChange={(e) => setNewAiReply(e.target.value)}
                  className="min-h-24 w-full resize-none rounded-xl border border-border bg-background p-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <label htmlFor="new-channel" className="text-sm font-medium text-foreground">{t('form.inbox.channelLabel')}</label>
                  <select
                    id="new-channel"
                    value={newChannel}
                    onChange={(e) => setNewChannel(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                  >
                    <option value="manual">{t('form.inbox.channel.manual')}</option>
                    <option value="whatsapp">{t('form.inbox.channel.whatsapp')}</option>
                    <option value="instagram">{t('form.inbox.channel.instagram')}</option>
                    <option value="messenger">{t('form.inbox.channel.messenger')}</option>
                    <option value="email">Email</option>
                  </select>
                </div>
                <div className="grid gap-2">
                  <label htmlFor="new-tags" className="text-sm font-medium text-foreground">{t('form.inbox.tagsLabel')}</label>
                  <input
                    id="new-tags"
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                  />
                </div>
              </div>
              <label className="grid gap-2 text-sm font-medium">{t('form.inbox.source')}<select value={newSource} onChange={(event) => setNewSource(event.target.value as 'manual' | 'test')} className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm"><option value="manual">{t('form.inbox.source.manual')}</option><option value="test">{t('form.inbox.source.test')}</option></select></label>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="h-10 rounded-xl px-4 text-sm font-medium border border-border hover:bg-muted text-muted-foreground transition-all"
                >
                  {t('form.common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 rounded-xl bg-primary text-primary-foreground px-5 text-sm font-medium shadow-sm transition-all hover:bg-primary/95 disabled:opacity-50"
                >
                  {isSaving ? t('form.common.saving') : t('form.inbox.saveLog')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Conversation Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200 motion-reduce:animate-none">
              <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="edit-conversation-title" className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border/50 bg-card p-6 shadow-lg relative animate-in zoom-in-95 duration-200">
            <button
              type="button"
              aria-label={t('common.closeMenu')}
              onClick={() => setIsEditOpen(false)}
              className="absolute end-4 top-4 rounded p-2 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <X className="size-5" />
            </button>
            <h3 id="edit-conversation-title" className="pe-10 font-heading font-bold text-lg text-foreground mb-4">{t('form.inbox.editLog')}</h3>
            <form onSubmit={handleEditConversation} className="space-y-4">
              <div className="grid gap-2">
                <label htmlFor="edit-customer-name" className="text-sm font-medium text-foreground">{t('form.inbox.customerName')}</label>
                <input
                  id="edit-customer-name"
                  data-dialog-initial-focus
                  type="text"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                />
              </div>
              <div className="grid gap-2"><label htmlFor="edit-customer-handle" className="text-sm font-medium">{t('form.inbox.handlePhone')}</label><input id="edit-customer-handle" value={newCustomerHandle} onChange={(event) => setNewCustomerHandle(event.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" /></div>

              <div className="grid gap-2">
                <label htmlFor="edit-customer-message" className="text-sm font-medium text-foreground">{t('form.inbox.customerMessageLabel')}</label>
                <textarea
                  id="edit-customer-message"
                  required
                  value={newCustomerMessage}
                  onChange={(e) => setNewCustomerMessage(e.target.value)}
                  className="min-h-24 w-full resize-none rounded-xl border border-border bg-background p-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="edit-ai-reply" className="text-sm font-medium text-foreground">{t('form.inbox.aiSavedReply')}</label>
                <textarea
                  id="edit-ai-reply"
                  value={newAiReply}
                  onChange={(e) => setNewAiReply(e.target.value)}
                  className="min-h-24 w-full resize-none rounded-xl border border-border bg-background p-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="edit-tags" className="text-sm font-medium text-foreground">{t('form.inbox.tagsLabel')}</label>
                <input
                  id="edit-tags"
                  type="text"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                />
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="h-10 rounded-xl px-4 text-sm font-medium border border-border hover:bg-muted text-muted-foreground transition-all"
                >
                  {t('form.common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 rounded-xl bg-primary text-primary-foreground px-5 text-sm font-medium shadow-sm transition-all hover:bg-primary/95 disabled:opacity-50"
                >
                  {isSaving ? t('form.common.updating') : t('form.inbox.updateLog')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
