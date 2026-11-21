'use client'

import * as React from 'react'
import Link from 'next/link'
import { Copy, FileText, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/components/providers'
import { resolveApiError } from '@/lib/resolve-api-message'

type SavedPost = {
  id: string
  title: string
  content: string
  platform: string
  scheduled_for: string | null
  status: 'draft' | 'scheduled' | 'published' | 'failed'
  created_at: string
  updated_at: string
}

const statusStyles: Record<SavedPost['status'], string> = {
  draft: 'border-border bg-muted text-muted-foreground',
  scheduled: 'border-primary/20 bg-primary/10 text-primary',
  published: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  failed: 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400',
}

export function SavedPostsView() {
  const { t, lang } = useApp()
  const [posts, setPosts] = React.useState<SavedPost[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDemo, setIsDemo] = React.useState(false)
  const [error, setError] = React.useState('')

  const loadPosts = React.useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const response = await fetch('/api/calendar?mode=library')
      const data = await response.json()
      if (response.status === 401) {
        window.location.href = '/login?next=/dashboard/posts'
        return
      }
      if (!response.ok) throw new Error(resolveApiError(data, t) || t('form.savedPosts.loadFailed'))
      setPosts(Array.isArray(data.posts) ? data.posts : [])
      setIsDemo(data.isDemo === true)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('form.savedPosts.loadFailed'))
    } finally {
      setIsLoading(false)
    }
  }, [t])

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
          {t('form.savedPosts.demoHint')}
        </p>
      )}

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
          <h2 className="mt-3 font-heading text-lg font-semibold">{t(isDemo ? 'form.savedPosts.demoEmptyTitle' : 'form.savedPosts.emptyTitle')}</h2>
          <p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">{t(isDemo ? 'form.savedPosts.demoHint' : 'form.savedPosts.emptyDescription')}</p>
          {!isDemo && (
            <Link href="/dashboard/post-generator" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
              <Plus className="size-4" />{t('form.post.generate')}
            </Link>
          )}
        </div>
      ) : (
        <section className="grid gap-4" aria-label={t('form.savedPosts.title')}>
          {posts.map((post) => (
            <article key={post.id} className="grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-heading text-lg font-semibold">{post.title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {post.platform.replaceAll('_', ' ')} · {new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(new Date(post.updated_at || post.created_at))}
                    {post.scheduled_for && ` · ${t('form.savedPosts.scheduledFor', { date: new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(post.scheduled_for)) })}`}
                  </p>
                </div>
                <span className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-xs font-medium ${statusStyles[post.status]}`}>
                  {t(`form.calendar.status.${post.status}`)}
                </span>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground/90">{post.content || t('form.savedPosts.emptyContent')}</p>
              {post.content && (
                <div className="flex justify-end border-t border-border/60 pt-3">
                  <button type="button" onClick={() => void copyPost(post.content)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    <Copy className="size-4" />{t('form.common.copy')}
                  </button>
                </div>
              )}
            </article>
          ))}
          <p className="text-center text-xs text-muted-foreground">{t('form.savedPosts.limitHint')}</p>
        </section>
      )}
    </div>
  )
}
