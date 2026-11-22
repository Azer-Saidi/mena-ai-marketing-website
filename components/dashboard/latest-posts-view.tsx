'use client'

import * as React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Copy, FileText, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/components/providers'
import { resolveApiError, resolveApiWarning } from '@/lib/resolve-api-message'

type SavedPost = {
  id: string
  title: string
  content: string
  has_image: boolean
  image_alt: string
  platform: string
  scheduled_for: string | null
  status: 'draft' | 'scheduled' | 'published' | 'failed'
  created_at: string
  updated_at: string
}

type PostEditDraft = {
  title: string
  content: string
  platform: string
  scheduledFor: string
}

function toLocalDateTimeValue(dateValue: string | null) {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return ''
  const localDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  const localTime = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  return `${localDate}T${localTime}`
}

const statusStyles: Record<SavedPost['status'], string> = {
  draft: 'border-border bg-muted text-muted-foreground',
  scheduled: 'border-primary/20 bg-primary/10 text-primary',
  published: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  failed: 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400',
}

export function LatestPostsView() {
  const router = useRouter()
  const { t, lang } = useApp()
  const [posts, setPosts] = React.useState<SavedPost[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDemo, setIsDemo] = React.useState(false)
  const [error, setError] = React.useState('')
  const [notice, setNotice] = React.useState('')
  const [deletingPostId, setDeletingPostId] = React.useState<string | null>(null)
  const [editingPostId, setEditingPostId] = React.useState<string | null>(null)
  const [editDraft, setEditDraft] = React.useState<PostEditDraft | null>(null)
  const [savingPostId, setSavingPostId] = React.useState<string | null>(null)

  const loadPosts = React.useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const response = await fetch('/api/calendar?mode=library')
      const data = await response.json()
      if (response.status === 401) {
        router.replace('/login?next=/dashboard/posts')
        return
      }
      if (!response.ok) throw new Error(resolveApiError(data, t) || t('form.latestPosts.loadFailed'))
      setPosts(Array.isArray(data.posts) ? data.posts : [])
      setIsDemo(data.isDemo === true)
      setNotice(resolveApiWarning(data, t) || '')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('form.latestPosts.loadFailed'))
    } finally {
      setIsLoading(false)
    }
  }, [router, t])

  React.useEffect(() => {
    const request = window.setTimeout(() => void loadPosts(), 0)
    return () => window.clearTimeout(request)
  }, [loadPosts])

  const copyPost = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      toast.success(t('form.common.copied'))
    } catch {
      toast.error(t('form.common.copyFailed'))
    }
  }

  const deletePost = async (post: SavedPost) => {
    if (!window.confirm(t('form.latestPosts.confirmDelete', { title: post.title }))) return

    setDeletingPostId(post.id)
    try {
      const response = await fetch(`/api/calendar/${post.id}`, { method: 'DELETE' })
      const data = await response.json().catch(() => ({}))
      if (response.status === 401) {
        router.replace('/login?next=/dashboard/posts')
        return
      }
      if (!response.ok) {
        throw new Error(resolveApiError(data, t) || t('form.latestPosts.deleteFailed'))
      }

      setPosts((current) => current.filter((item) => item.id !== post.id))
      toast.success(t('form.latestPosts.deleted'))
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : t('form.latestPosts.deleteFailed'))
    } finally {
      setDeletingPostId(null)
    }
  }

  const startEditing = (post: SavedPost) => {
    setEditingPostId(post.id)
    setEditDraft({
      title: post.title,
      content: post.content,
      platform: post.platform,
      scheduledFor: toLocalDateTimeValue(post.scheduled_for),
    })
  }

  const cancelEditing = () => {
    setEditingPostId(null)
    setEditDraft(null)
  }

  const savePost = async (event: React.FormEvent<HTMLFormElement>, post: SavedPost) => {
    event.preventDefault()
    if (!editDraft) return
    if (!editDraft.title.trim() || !editDraft.content.trim()) {
      toast.error(t('form.latestPosts.fieldsRequired'))
      return
    }

    setSavingPostId(post.id)
    try {
      const response = await fetch(`/api/calendar/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editDraft.title.trim(),
          content: editDraft.content.trim(),
          platform: editDraft.platform,
          scheduledFor: editDraft.scheduledFor ? new Date(editDraft.scheduledFor).toISOString() : null,
          status: editDraft.scheduledFor ? 'scheduled' : post.status === 'scheduled' ? 'draft' : post.status,
        }),
      })
      const data = await response.json().catch(() => ({}))
      if (response.status === 401) {
        router.replace('/login?next=/dashboard/posts')
        return
      }
      if (!response.ok) {
        throw new Error(resolveApiError(data, t) || t('form.latestPosts.saveFailed'))
      }

      setPosts((current) => current.map((item) => (item.id === post.id ? data.item : item)))
      cancelEditing()
      toast.success(t('form.latestPosts.updated'))
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : t('form.latestPosts.saveFailed'))
    } finally {
      setSavingPostId(null)
    }
  }

  return (
    <div className="grid gap-5">
      <section className="flex justify-end">
        <Link
          href="/dashboard/post-generator"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Plus className="size-4" />
          {t('form.post.generate')}
        </Link>
      </section>

      {isDemo && (
        <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-800 dark:text-amber-300">
          {t('form.latestPosts.demoHint')}
        </p>
      )}

      {notice && <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-800 dark:text-amber-300">{notice}</p>}

      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
          <span>{error}</span>
          <button type="button" onClick={() => void loadPosts()} className="min-h-10 font-semibold text-primary underline">
            {t('dash.products.retry')}
          </button>
        </div>
      ) : isLoading ? (
        <div aria-busy="true" className="grid gap-3">
          <div className="h-36 animate-pulse rounded-2xl bg-muted" />
          <div className="h-36 animate-pulse rounded-2xl bg-muted" />
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-5 py-12 text-center">
          <FileText className="mx-auto size-8 text-muted-foreground" />
          <h2 className="mt-3 font-heading text-lg font-semibold">{t(isDemo ? 'form.latestPosts.demoEmptyTitle' : 'form.latestPosts.emptyTitle')}</h2>
          {!isDemo && <p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">{t('form.latestPosts.emptyDescription')}</p>}
          {!isDemo && (
            <Link href="/dashboard/post-generator" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
              <Plus className="size-4" />{t('form.post.generate')}
            </Link>
          )}
        </div>
      ) : (
        <section className="grid gap-4" aria-label={t('form.latestPosts.title')}>
          {posts.map((post) => (
            <article key={post.id} className="grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-heading text-lg font-semibold">{post.title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {post.platform.replaceAll('_', ' ')} · {new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(new Date(post.created_at))}
                    {post.scheduled_for && ` · ${t('form.latestPosts.scheduledFor', { date: new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(post.scheduled_for)) })}`}
                  </p>
                </div>
                <span className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-xs font-medium ${statusStyles[post.status]}`}>
                  {t(`form.calendar.status.${post.status}`)}
                </span>
              </div>
              {post.has_image && <Image src={`/api/calendar/${encodeURIComponent(post.id)}/image`} alt={post.image_alt || post.title} width={1080} height={1080} unoptimized loading="lazy" className="max-h-[520px] w-full rounded-xl border border-border/70 bg-muted/20 object-contain" />}
              {editingPostId === post.id && editDraft ? (
                <form className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4" onSubmit={(event) => void savePost(event, post)}>
                  <label className="grid gap-1.5 text-sm font-medium">
                    {t('form.latestPosts.editTitle')}
                    <input required maxLength={160} value={editDraft.title} onChange={(event) => setEditDraft({ ...editDraft, title: event.target.value })} className="min-h-11 rounded-lg border border-input bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                  </label>
                  <label className="grid gap-1.5 text-sm font-medium">
                    {t('form.latestPosts.editCaption')}
                    <textarea required rows={6} value={editDraft.content} onChange={(event) => setEditDraft({ ...editDraft, content: event.target.value })} className="min-h-32 resize-y rounded-lg border border-input bg-background px-3 py-2 font-normal leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5 text-sm font-medium">
                      {t('form.post.platform')}
                      <select value={editDraft.platform} onChange={(event) => setEditDraft({ ...editDraft, platform: event.target.value })} className="min-h-11 rounded-lg border border-input bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <option value="instagram">{t('form.option.platform.instagram')}</option>
                        <option value="facebook">{t('form.option.platform.facebook')}</option>
                        <option value="whatsapp_status">{t('form.option.platform.whatsapp')}</option>
                      </select>
                    </label>
                    <label className="grid gap-1.5 text-sm font-medium">
                      {t('form.latestPosts.scheduleDate')}
                      <input type="datetime-local" value={editDraft.scheduledFor} onChange={(event) => setEditDraft({ ...editDraft, scheduledFor: event.target.value })} className="min-h-11 rounded-lg border border-input bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                    </label>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" onClick={cancelEditing} disabled={savingPostId === post.id} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted disabled:opacity-60">
                      <X className="size-4" />{t('form.common.cancel')}
                    </button>
                    <button type="submit" disabled={savingPostId === post.id} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-wait disabled:opacity-60">
                      {savingPostId === post.id && <Loader2 className="size-4 animate-spin" />}{t(savingPostId === post.id ? 'form.latestPosts.saving' : 'form.common.save')}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground/90">{post.content || t('form.latestPosts.emptyContent')}</p>
              )}
              <div className="flex flex-wrap justify-end gap-2 border-t border-border/60 pt-3">
                {post.content && editingPostId !== post.id && (
                  <button type="button" onClick={() => void copyPost(post.content)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    <Copy className="size-4" />{t('form.common.copy')}
                  </button>
                )}
                {editingPostId !== post.id && (
                  <button type="button" onClick={() => startEditing(post)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    <Pencil className="size-4" />{t('form.latestPosts.edit')}
                  </button>
                )}
                <button type="button" disabled={deletingPostId === post.id} onClick={() => void deletePost(post)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-destructive/30 px-3 text-sm font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60">
                  {deletingPostId === post.id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                  {t('form.latestPosts.delete')}
                </button>
              </div>
            </article>
          ))}
          <p className="text-center text-xs text-muted-foreground">{t('form.latestPosts.limitHint')}</p>
        </section>
      )}
    </div>
  )
}
