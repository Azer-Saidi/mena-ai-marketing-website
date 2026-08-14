'use client'

import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { CalendarDays, Check, Copy, Loader2, RefreshCw, Save, Sparkles, Wand2 } from 'lucide-react'
import { useApp } from '@/components/providers'
import {
  ARABIC_DIALECTS,
  CONTENT_LANGUAGES,
  POST_LENGTHS,
  POST_PLATFORMS,
  POST_TONES,
} from '@/lib/form-options'
import type { TranslationKey } from '@/lib/i18n'
import { resolveApiError, resolveApiWarning } from '@/lib/resolve-api-message'
import { cn } from '@/lib/utils'

export function PostGeneratorForm() {
  const { t } = useApp()
  const searchParams = useSearchParams()
  const [platform, setPlatform] = React.useState<string>(POST_PLATFORMS[0].value)
  const [tone, setTone] = React.useState<string>(POST_TONES[1].value)
  const [length, setLength] = React.useState<string>(POST_LENGTHS[1].value)
  const [language, setLanguage] = React.useState<string>(CONTENT_LANGUAGES[0].value)
  const [dialect, setDialect] = React.useState<string>(ARABIC_DIALECTS[0].value)
  const [topic, setTopic] = React.useState('')
  const [audience, setAudience] = React.useState('')
  const [draft, setDraft] = React.useState('')
  const [status, setStatus] = React.useState('')
  const [postId, setPostId] = React.useState<string | null>(null)
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [error, setError] = React.useState('')
  const [copied, setCopied] = React.useState(false)
  const [scheduledFor, setScheduledFor] = React.useState('')

  React.useEffect(() => {
    const prefill = searchParams.get('scheduledFor')
    if (prefill && !scheduledFor) {
      setScheduledFor(prefill)
    }
  }, [scheduledFor, searchParams])

  const generatePost = React.useCallback(async () => {
    setError('')
    setStatus('')
    setPostId(null)
    setIsGenerating(true)

    try {
      const response = await fetch('/api/generate-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, tone, length, language, dialect, topic, audience }),
      })

      const data = await response.json()

      if (response.status === 429 && data.errorCode === 'RATE_LIMIT') {
        setError(t('form.post.error.rateLimit'))
        return
      }

      if (!response.ok) {
        throw new Error(resolveApiError(data, t))
      }

      setDraft(data.text)
      setPostId(data.id)
      setStatus(
        data.mode === 'demo'
          ? t('form.post.status.demo')
          : data.saved
            ? t('form.post.status.saved')
            : t('form.post.status.unsaved'),
      )

      const warning = resolveApiWarning(data, t)
      if (warning) setError(warning)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('api.error.generatePostFailed'))
    } finally {
      setIsGenerating(false)
    }
  }, [audience, dialect, language, length, platform, t, tone, topic])

  const copyDraft = React.useCallback(async () => {
    if (!draft) return
    await navigator.clipboard.writeText(draft)
    setCopied(true)
    setStatus(t('form.post.status.copied'))
    setTimeout(() => setCopied(false), 2000)
  }, [draft, t])

  const updatePostSchedule = React.useCallback(
    async (nextStatus: 'draft' | 'scheduled') => {
      if (!postId) {
        setError(t('form.post.error.generateFirst'))
        return
      }
      setError('')
      try {
        const response = await fetch(`/api/calendar/${postId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: nextStatus,
            scheduledFor:
              nextStatus === 'scheduled' ? new Date(scheduledFor).toISOString() : null,
          }),
        })
        const data = await response.json()
        if (!response.ok) {
          throw new Error(resolveApiError(data, t))
        }
        setStatus(
          nextStatus === 'scheduled'
            ? t('form.post.status.scheduled')
            : t('form.post.status.draftSaved'),
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : t('api.error.updatePostFailed'))
      }
    },
    [postId, scheduledFor, t],
  )

  const isArabic = language === 'Arabic'

  return (
    <section id="post-generator" className="scroll-mt-20">
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-linear-to-br from-primary/20 to-primary/5">
            <Wand2 className="size-5 text-primary" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground">{t('form.post.title')}</h2>
            <p className="text-sm text-muted-foreground">{t('form.post.subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)]">
        <div className="rounded-2xl border border-border/50 bg-card shadow-sm">
          <div className="border-b border-border/50 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary ring-1 ring-inset ring-primary/20">
                <Sparkles className="size-3" />
                {t('form.post.aiPowered')}
              </span>
              <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:text-emerald-400">
                {t('form.post.connected')}
              </span>
            </div>
          </div>

          <div className="p-5">
            <div className="grid gap-5" suppressHydrationWarning>
              <div className="grid gap-2">
                <label htmlFor="topic" className="text-sm font-medium text-foreground">
                  {t('form.post.topic')} <span className="text-destructive">*</span>
                </label>
                <input
                  id="topic"
                  value={topic}
                  suppressHydrationWarning
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={t('form.post.topicPlaceholder')}
                  className="h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="audience" className="text-sm font-medium text-foreground">
                  {t('form.post.audience')}
                </label>
                <input
                  id="audience"
                  value={audience}
                  suppressHydrationWarning
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder={t('form.post.audiencePlaceholder')}
                  className="h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <ChipSelect
                  label={t('form.post.platform')}
                  value={platform}
                  options={POST_PLATFORMS}
                  onChange={setPlatform}
                  t={t}
                />
                <ChipSelect
                  label={t('form.post.tone')}
                  value={tone}
                  options={POST_TONES}
                  onChange={setTone}
                  t={t}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <ChipSelect
                  label={t('form.post.length')}
                  value={length}
                  options={POST_LENGTHS}
                  onChange={setLength}
                  t={t}
                />
                <ChipSelect
                  label={t('form.post.language')}
                  value={language}
                  options={CONTENT_LANGUAGES}
                  onChange={setLanguage}
                  t={t}
                />
                {isArabic && (
                  <ChipSelect
                    label={t('form.post.dialect')}
                    value={dialect}
                    options={ARABIC_DIALECTS}
                    onChange={setDialect}
                    t={t}
                  />
                )}
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  <span className="mt-0.5 shrink-0">⚠️</span>
                  {error}
                </div>
              )}

              {status && !error && (
                <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-primary">
                  <Check className="mt-0.5 size-4 shrink-0" />
                  {status}
                </div>
              )}

              <button
                type="button"
                onClick={generatePost}
                disabled={isGenerating || !topic.trim()}
                suppressHydrationWarning
                className={cn(
                  'inline-flex h-11 w-fit items-center gap-2 rounded-xl px-6 text-sm font-medium shadow-md transition-all',
                  'bg-linear-to-r from-primary to-primary/90 text-primary-foreground shadow-primary/20',
                  'hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0',
                  'disabled:opacity-50 disabled:pointer-events-none disabled:shadow-none',
                )}
              >
                {isGenerating ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                {isGenerating ? t('form.post.generating') : t('form.post.generate')}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border/50 bg-card shadow-sm">
          <div className="border-b border-border/50 p-5">
            <h3 className="font-medium text-foreground">{t('form.post.draftTitle')}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {postId
                ? t('form.post.draftSaved', { id: postId })
                : t('form.post.draftEmpty')}
            </p>
          </div>

          <div className="p-5">
            <div className="grid gap-4">
              <div className="relative">
                <textarea
                  value={draft}
                  suppressHydrationWarning
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t('form.post.draftPlaceholder')}
                  className={cn(
                    'min-h-[280px] w-full resize-none rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed outline-none transition-all',
                    'placeholder:text-muted-foreground/50 focus:border-primary focus:ring-4 focus:ring-primary/10',
                    isArabic && draft && 'text-right font-arabic',
                  )}
                  dir={isArabic && draft ? 'rtl' : 'ltr'}
                />
                {isGenerating && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-card/80 backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-3">
                      <div className="relative">
                        <div className="size-12 rounded-full border-2 border-primary/20" />
                        <div className="absolute inset-0 size-12 animate-spin rounded-full border-2 border-transparent border-t-primary" />
                      </div>
                      <p className="text-sm font-medium text-muted-foreground">
                        {t('form.post.crafting')}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!draft}
                  onClick={copyDraft}
                  suppressHydrationWarning
                  className={cn(
                    'inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3.5 text-sm font-medium transition-all',
                    'text-muted-foreground hover:bg-muted hover:text-foreground',
                    'disabled:opacity-40 disabled:pointer-events-none',
                    copied && 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
                  )}
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? t('form.common.copied') : t('form.common.copy')}
                </button>
                <button
                  type="button"
                  disabled={!draft || !postId}
                  onClick={() => updatePostSchedule('draft')}
                  suppressHydrationWarning
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3.5 text-sm font-medium text-muted-foreground transition-all hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Save className="size-3.5" />
                  {postId ? t('form.common.saveDraft') : t('form.common.save')}
                </button>
                <button
                  type="button"
                  disabled={!draft || !postId || !scheduledFor}
                  onClick={() => updatePostSchedule('scheduled')}
                  suppressHydrationWarning
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3.5 text-sm font-medium text-primary transition-all hover:bg-primary/10 hover:text-primary disabled:opacity-40 disabled:pointer-events-none"
                >
                  <CalendarDays className="size-3.5" />
                  {t('form.post.schedule')}
                </button>
                <button
                  type="button"
                  disabled={!draft || isGenerating}
                  onClick={generatePost}
                  suppressHydrationWarning
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3.5 text-sm font-medium text-muted-foreground transition-all hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:pointer-events-none"
                >
                  <RefreshCw className={cn('size-3.5', isGenerating && 'animate-spin')} />
                  {t('form.common.regenerate')}
                </button>
              </div>
              <div className="grid gap-2 rounded-xl border border-border/60 bg-muted/20 p-3">
                <label htmlFor="scheduled-for" className="text-xs font-medium text-foreground">
                  {t('form.post.scheduleDate')}
                </label>
                <input
                  id="scheduled-for"
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none transition-all focus:border-primary focus:ring-3 focus:ring-primary/10"
                />
                <p className="text-xs text-muted-foreground">{t('form.post.scheduleHint')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function ChipSelect({
  label,
  value,
  options,
  onChange,
  t,
}: {
  label: string
  value: string
  options: readonly { value: string; key: TranslationKey }[]
  onChange: (value: string) => void
  t: (key: TranslationKey, params?: Record<string, string>) => string
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            suppressHydrationWarning
            className={cn(
              'inline-flex h-8 items-center rounded-lg px-3 text-xs font-medium transition-all duration-200',
              value === option.value
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'bg-muted/80 text-muted-foreground hover:bg-muted hover:text-foreground ring-1 ring-inset ring-border/50',
            )}
          >
            {t(option.key)}
          </button>
        ))}
      </div>
    </div>
  )
}
