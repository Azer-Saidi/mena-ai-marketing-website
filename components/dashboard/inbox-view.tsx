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
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { FormFeedback } from '@/components/dashboard/form-feedback'
import { useApp } from '@/components/providers'
import { formatDate, formatDateTime } from '@/lib/format'
import { resolveApiError, resolveApiWarning } from '@/lib/resolve-api-message'
import type { TranslationKey } from '@/lib/i18n'

type Conversation = {
  id: string
  customer_name: string
  customer_message: string
  ai_reply: string | null
  channel: string
  tags: string[]
  created_at: string
}

const channelOptions: { id: string; labelKey: TranslationKey }[] = [
  { id: 'all', labelKey: 'form.inbox.channel.all' },
  { id: 'manual', labelKey: 'form.inbox.channel.manual' },
  { id: 'whatsapp', labelKey: 'form.inbox.channel.whatsapp' },
  { id: 'instagram', labelKey: 'form.inbox.channel.instagram' },
  { id: 'facebook', labelKey: 'form.inbox.channel.facebook' },
]

export function InboxView({ initialFilter }: { initialFilter?: string }) {
  const { t, lang } = useApp()
  const router = useRouter()
  const pathname = usePathname()
  const [conversations, setConversations] = React.useState<Conversation[]>([])
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [selectedChannel, setSelectedChannel] = React.useState('all')
  const [onlyWithoutReply, setOnlyWithoutReply] = React.useState(initialFilter === 'no-reply')
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)
  const [warning, setWarning] = React.useState('')
  const [fetchError, setFetchError] = React.useState('')

  // Modals / Editing States
  const [isAddOpen, setIsAddOpen] = React.useState(false)
  const [isEditOpen, setIsEditOpen] = React.useState(false)
  const [newCustomerName, setNewCustomerName] = React.useState('')
  const [newCustomerMessage, setNewCustomerMessage] = React.useState('')
  const [newAiReply, setNewAiReply] = React.useState('')
  const [newChannel, setNewChannel] = React.useState('manual')
  const [newTags, setNewTags] = React.useState('')

  const [copiedMessage, setCopiedMessage] = React.useState(false)
  const [copiedReply, setCopiedReply] = React.useState(false)
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const returnFocusRef = React.useRef<HTMLElement | null>(null)

  const fetchConversations = React.useCallback(async () => {
    setIsLoading(true)
    setFetchError('')
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.append('q', searchQuery)
      if (selectedChannel && selectedChannel !== 'all') params.append('channel', selectedChannel)

      const response = await fetch(`/api/conversations?${params.toString()}`)
      const data = await response.json()
      if (response.ok) {
        const nextConversations: Conversation[] = data.conversations || []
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
  }, [searchQuery, selectedChannel, onlyWithoutReply, t])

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

  const visibleConversations = onlyWithoutReply
    ? conversations.filter((conversation) => !conversation.ai_reply?.trim())
    : conversations
  const selectedConversation = visibleConversations.find((c) => c.id === selectedId)

  const toggleReplyFilter = () => {
    const nextFilter = !onlyWithoutReply
    const nextVisible = nextFilter
      ? conversations.filter((conversation) => !conversation.ai_reply?.trim())
      : conversations
    setOnlyWithoutReply(nextFilter)
    setSelectedId(nextVisible[0]?.id ?? null)
    router.replace(nextFilter ? `${pathname}?filter=no-reply` : pathname, { scroll: false })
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
          customerName: newCustomerName.trim() || t('form.inbox.unknownCustomer'),
          customerMessage: newCustomerMessage,
          aiReply: newAiReply,
          channel: newChannel,
          tags: newTags ? newTags.split(',').map((t) => t.trim()) : [],
        }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(resolveApiError(data, t) || t('form.inbox.error.saveFailed'))
      setConversations((prev) => [data.conversation, ...prev])
      setSelectedId(data.conversation.id)
      setIsAddOpen(false)
      setNewCustomerName('')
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
          customerName: newCustomerName,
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
    if (!confirm(t('form.inbox.confirmDelete'))) return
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
    setNewCustomerMessage(selectedConversation.customer_message)
    setNewAiReply(selectedConversation.ai_reply || '')
    setNewTags(selectedConversation.tags?.join(', ') || '')
    setIsEditOpen(true)
  }

  return (
    <div className="grid gap-6">
      {fetchError && <FormFeedback>{fetchError}</FormFeedback>}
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
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      {/* Sidebar List */}
      <div className="flex flex-col rounded-2xl border border-border/50 bg-card shadow-sm overflow-hidden h-[680px]">
        {/* Search & Actions Header */}
        <div className="p-4 border-b border-border/50 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-semibold text-foreground text-sm">{t('form.inbox.title')}</h3>
            <button
              onClick={(event) => { returnFocusRef.current = event.currentTarget; setIsAddOpen(true) }}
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
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-muted/30 ps-10 pe-4 text-sm outline-none transition-all placeholder:text-muted-foreground/50 focus:border-primary focus:ring-3 focus:ring-primary/10"
            />
          </div>

          {/* Channel Tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {channelOptions.map((chan) => (
              <button
                key={chan.id}
                onClick={() => setSelectedChannel(chan.id)}
                className={cn(
                  'shrink-0 h-7 rounded-lg px-2.5 text-xs font-medium transition-all',
                  selectedChannel === chan.id
                    ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {t(chan.labelKey)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={onlyWithoutReply}
              onClick={toggleReplyFilter}
              className={cn(
                'shrink-0 h-7 rounded-lg px-2.5 text-xs font-medium transition-all',
                onlyWithoutReply
                  ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Filter className="me-1 inline size-3.5" />
              {t('dash.home.attention.unanswered')}
            </button>
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-none">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="size-8 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
              <p className="text-xs text-muted-foreground">{t('form.inbox.loading')}</p>
            </div>
          ) : visibleConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4">
              <FolderMinus className="size-8 text-muted-foreground/45 mb-2" />
              <p className="text-sm font-medium text-foreground">{onlyWithoutReply && conversations.length > 0 ? t('form.inbox.noSavedReplies') : t('form.inbox.empty')}</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
                {t('form.inbox.emptyHintAdjust')}
              </p>
              {onlyWithoutReply && <button type="button" onClick={toggleReplyFilter} className="mt-3 min-h-11 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted">{t('form.inbox.showAll')}</button>}
            </div>
          ) : (
            visibleConversations.map((convo) => (
              <button
                key={convo.id}
                onClick={() => setSelectedId(convo.id)}
                className={cn(
                  'w-full text-start rounded-xl p-3.5 transition-all flex flex-col gap-1.5 relative border border-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  selectedId === convo.id
                    ? 'bg-primary/5 border-primary/20 shadow-sm'
                    : 'hover:bg-muted/30 hover:border-border/30',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-foreground truncate max-w-[150px]">
                    {convo.customer_name}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {formatDate(convo.created_at, lang, { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {convo.customer_message}
                </p>
                <div className="flex items-center justify-between mt-1">
                  <span className="inline-flex items-center rounded-full bg-muted/65 px-2 py-0.5 text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {convo.channel}
                  </span>
                  {convo.tags && convo.tags.length > 0 && (
                    <span className="text-[9px] text-primary/70 font-semibold truncate max-w-[120px]">
                      #{convo.tags[0]}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Detail Pane */}
      <div className="rounded-2xl border border-border/50 bg-card shadow-sm overflow-hidden h-[680px] flex flex-col">
        {selectedConversation ? (
          <>
            {/* Detail Header */}
            <div className="p-5 border-b border-border/50 flex items-center justify-between bg-muted/10">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-accent/20 font-bold text-primary text-sm">
                  {selectedConversation.customer_name.charAt(0).toUpperCase()}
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
                  className="flex size-9 items-center justify-center rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                  title={t('form.inbox.editDetails')}
                >
                  <Edit2 className="size-4" />
                </button>
                <button
                  onClick={() => handleDeleteConversation(selectedConversation.id)}
                  className="flex size-9 items-center justify-center rounded-xl border border-border hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                  title={t('form.inbox.deleteLog')}
                >
                  <Trash2 className="size-4" />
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
                  <button
                    onClick={() => copyToClipboard(selectedConversation.customer_message, 'msg')}
                    className="text-xs text-muted-foreground/60 hover:text-foreground flex items-center gap-1 transition-all"
                  >
                    {copiedMessage ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                    {copiedMessage ? t('form.common.copied') : t('form.common.copy')}
                  </button>
                </div>
                <div className="bg-muted/30 rounded-2xl border border-border/40 p-4">
                  <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                    {selectedConversation.customer_message}
                  </p>
                </div>
              </div>

              {/* AI reply block */}
              {selectedConversation.ai_reply ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="size-3.5" /> {t('form.inbox.aiResponse')}
                    </span>
                    <button
                      onClick={() => copyToClipboard(selectedConversation.ai_reply!, 'reply')}
                      className="text-xs text-muted-foreground/60 hover:text-primary flex items-center gap-1 transition-all"
                    >
                      {copiedReply ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                      {copiedReply ? t('form.common.copied') : t('form.common.copy')}
                    </button>
                  </div>
                  <div className="bg-primary/5 rounded-2xl border border-primary/10 p-4">
                    <p
                      className="text-sm leading-relaxed text-foreground whitespace-pre-wrap font-arabic text-right"
                      dir="rtl"
                    >
                      {selectedConversation.ai_reply}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border/80 bg-muted/15 p-6 text-center">
                  <p className="text-sm text-muted-foreground font-medium">{t('form.inbox.noReplyYet')}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t('form.inbox.noReplyHint')}</p>
                </div>
              )}

              {/* Tags Section */}
              <div className="pt-2 border-t border-border/40">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Hash className="size-3.5" /> {t('form.inbox.tagsChannels')}
                </span>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    {t('form.inbox.channelPrefix', { name: selectedConversation.channel })}
                  </span>
                  {selectedConversation.tags?.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-full bg-muted/80 px-3 py-1 text-xs font-semibold text-muted-foreground"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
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
                    <option value="facebook">{t('form.inbox.channel.facebook')}</option>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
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
