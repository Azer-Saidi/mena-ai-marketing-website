'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowRight, CalendarDays, Check, Copy, Loader2, RefreshCw, Save, Sparkles, Wand2 } from 'lucide-react'
import { useApp } from '@/components/providers'
import { FormFeedback } from '@/components/dashboard/form-feedback'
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
  const [scheduledFor, setScheduledFor] = React.useState(() => searchParams.get('scheduledFor') ?? '')
  const [visualHandoff, setVisualHandoff] = React.useState<{ topic: string; altText: string; image: string | null; ratio: string } | null>(null)
  const [calendarHandoffTitle, setCalendarHandoffTitle] = React.useState('')
  const [campaignHandoff, setCampaignHandoff] = React.useState<{ id: string; name: string } | null>(null)

  React.useEffect(() => {
    const campaignId = searchParams.get('campaignId')
    if (!campaignId) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void fetch(`/api/campaigns/${encodeURIComponent(campaignId)}`)
        .then(async (response) => {
          const data = await response.json()
          if (!response.ok) throw new Error(data.error || t('campaigns.loadFailed'))
          return data as { campaign: { id: string; name: string; goal: string; audience: string; channels: string[]; language: string; tone: string } }
        })
        .then(({ campaign }) => {
          if (cancelled) return
          const postPlatform = campaign.channels.find((channel) => ['instagram', 'facebook', 'whatsapp_status'].includes(channel)) || 'instagram'
          const platforms: Record<string, string> = { instagram: 'Instagram', facebook: 'Facebook', whatsapp_status: 'WhatsApp Status' }
          const tones: Record<string, string> = { friendly: 'Friendly', professional: 'Professional', persuasive: 'Persuasive', luxury: 'Promotional' }
          const languages: Record<string, string> = { ar: 'Arabic', en: 'English', fr: 'French' }
          if (searchParams.get('from') !== 'visual-studio') setTopic(campaign.goal)
          setAudience(campaign.audience)
          setPlatform(platforms[postPlatform] || 'Instagram')
          setTone(tones[campaign.tone] || 'Friendly')
          setLanguage(languages[campaign.language] || 'Arabic')
          setCampaignHandoff({ id: campaign.id, name: campaign.name })
        })
        .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : t('campaigns.loadFailed')) })
    }, 0)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [searchParams, t])

  React.useEffect(() => {
    const source = searchParams.get('from')
    if (source !== 'visual-studio' && source !== 'calendar') return
    const handoffTimer = window.setTimeout(() => {
      try {
        const handoff = sessionStorage.getItem(source === 'calendar' ? 'mena-ai-calendar-handoff' : 'mena-ai-visual-handoff')
        if (!handoff) return
        const parsed = JSON.parse(handoff) as { topic?: string; content?: string; postId?: string; altText?: string; image?: string | null; ratio?: string }
        setTopic(parsed.topic ?? '')
        if (source === 'calendar') {
          setDraft(parsed.content ?? '')
          setPostId(parsed.postId ?? null)
          setCalendarHandoffTitle(parsed.topic ?? '')
        } else {
          setVisualHandoff({ topic: parsed.topic ?? '', altText: parsed.altText ?? '', image: parsed.image ?? null, ratio: parsed.ratio ?? 'square' })
        }
        sessionStorage.removeItem(source === 'calendar' ? 'mena-ai-calendar-handoff' : 'mena-ai-visual-handoff')
      } catch { /* ignore invalid handoff data */ }
    }, 0)
    return () => window.clearTimeout(handoffTimer)
  }, [searchParams])

  const generatePost = React.useCallback(async () => {
    setError('')
    setStatus('')
    setPostId(null)
    setIsGenerating(true)

    try {
      const response = await fetch('/api/generate-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          tone,
          length,
          language,
          dialect,
          topic,
          audience,
          ...(campaignHandoff ? { campaignId: campaignHandoff.id } : {}),
          ...(visualHandoff?.image ? { imageData: visualHandoff.image, imageAlt: visualHandoff.altText } : {}),
        }),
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
  }, [audience, campaignHandoff, dialect, language, length, platform, t, tone, topic, visualHandoff])

  const copyDraft = React.useCallback(async () => {
    if (!draft) return
    try {
      await navigator.clipboard.writeText(draft)
      setCopied(true)
      setStatus(t('form.post.status.copied'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError(t('form.common.copyFailed'))
    }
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
            title: topic.trim(),
            content: draft,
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
    [draft, postId, scheduledFor, t, topic],
  )

  const isArabic = language === 'Arabic'

  return (
    <section id="post-generator" className="scroll-mt-20">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
            <Wand2 className="size-5" />
          </div>
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              MENA AI · STUDIO
            </p>
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('form.post.title')}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('form.post.subtitle')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start rounded-full border border-border/70 bg-card px-3 py-2 text-xs font-medium text-muted-foreground sm:self-auto">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/50" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
          {t('form.post.connected')}
        </div>
      </div>

      <div className="grid items-stretch gap-5 md:grid-cols-[minmax(0,1.08fr)_minmax(290px,0.92fr)]">
        {campaignHandoff && <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm"><div><p className="font-medium">{t('campaigns.postHandoff', { name: campaignHandoff.name })}</p><p className="mt-1 text-xs text-muted-foreground">{t('campaigns.postHandoffHint')}</p></div><Link href="/dashboard/campaigns" className="min-h-10 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted">{t('campaigns.backToCampaigns')}</Link></div>}
        {calendarHandoffTitle && <div className="md:col-span-2 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm"><p className="font-medium">Post handed off from Content Calendar</p><p className="mt-1 text-muted-foreground">Edit its caption here and save the existing post. No publishing happens automatically.</p></div>}
        {visualHandoff && <div className="md:col-span-2 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm"><p className="font-medium">Visual draft sent from Visual AI Studio</p><p className="mt-1 text-muted-foreground">The image will be saved with this post when you generate the caption. Your topic has been filled in from the visual brief.</p><div className="mt-3 flex items-center gap-3">{visualHandoff.image && <Image src={visualHandoff.image} alt={visualHandoff.altText} width={80} height={80} unoptimized className="size-20 rounded-lg object-cover" />}<span className="text-xs text-muted-foreground">{visualHandoff.ratio} · {visualHandoff.altText}</span></div></div>}
        <div className="overflow-hidden rounded-[1.75rem] border border-border/70 border-t-4 border-t-primary bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/20 px-5 py-4 sm:px-7">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary">01</span>
              <p className="text-sm font-semibold text-foreground">{t('form.post.topic')}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" />
              {t('form.post.aiPowered')}
            </span>
          </div>

          <div className="grid gap-5 p-5 sm:gap-6 sm:p-7" suppressHydrationWarning>
            <div className="grid gap-2">
              <label htmlFor="topic" className="text-sm font-semibold text-foreground">
                {t('form.post.topic')} <span className="text-destructive">*</span>
              </label>
              <input
                id="topic"
                required
                value={topic}
                suppressHydrationWarning
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t('form.post.topicPlaceholder')}
                className="h-12 w-full rounded-xl border border-border/80 bg-muted/20 px-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>

            <div className="grid gap-2">
              <label htmlFor="audience" className="text-sm font-semibold text-foreground">
                {t('form.post.audience')}
              </label>
              <input
                id="audience"
                value={audience}
                suppressHydrationWarning
                onChange={(e) => setAudience(e.target.value)}
                placeholder={t('form.post.audiencePlaceholder')}
                className="h-12 w-full rounded-xl border border-border/80 bg-muted/20 px-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>

            <div className="rounded-2xl border border-border/70 bg-muted/20 p-4 sm:p-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('form.post.platform')} & {t('form.post.tone')}
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <ChipSelect label={t('form.post.platform')} value={platform} options={POST_PLATFORMS} onChange={setPlatform} t={t} />
                <ChipSelect label={t('form.post.tone')} value={tone} options={POST_TONES} onChange={setTone} t={t} />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <ChipSelect label={t('form.post.length')} value={length} options={POST_LENGTHS} onChange={setLength} t={t} />
              <ChipSelect label={t('form.post.language')} value={language} options={CONTENT_LANGUAGES} onChange={setLanguage} t={t} />
              {isArabic && <ChipSelect label={t('form.post.dialect')} value={dialect} options={ARABIC_DIALECTS} onChange={setDialect} t={t} />}
            </div>

            {error && <FormFeedback className="flex items-start gap-2"><span aria-hidden="true" className="mt-0.5 shrink-0">!</span>{error}</FormFeedback>}
            {status && !error && <FormFeedback variant="success" className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0" />{status}</FormFeedback>}

            <div className="border-t border-border/60 pt-5">
              <button
                type="button"
                onClick={generatePost}
                disabled={isGenerating || !topic.trim()}
                suppressHydrationWarning
                className={cn(
                  'inline-flex h-14 w-full items-center gap-3 rounded-2xl px-5 text-sm font-semibold transition-all duration-200',
                  'bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25 active:translate-y-0',
                  'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:pointer-events-none disabled:opacity-70 disabled:shadow-none',
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/15">
                  {isGenerating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                </span>
                <span>{isGenerating ? t('form.post.generating') : t('form.post.generate')}</span>
                {!isGenerating && <ArrowRight className="ml-auto size-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm xl:sticky xl:top-6">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-4 sm:px-6">
            <div>
              <h3 className="font-semibold text-foreground">{t('form.post.draftTitle')}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{postId ? t('form.post.draftSaved', { id: postId }) : t('form.post.draftEmpty')}</p>
            </div>
            <span className="rounded-lg border border-border/70 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">{t('form.post.platform')}</span>
          </div>

          <div className="grid gap-4 p-5 sm:p-6">
            <div className="relative">
              <textarea
                aria-label={t('form.post.draftTitle')}
                value={draft}
                suppressHydrationWarning
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t('form.post.draftPlaceholder')}
                className={cn(
                  'min-h-[300px] w-full resize-y rounded-2xl border border-border/70 bg-muted/20 p-5 text-sm leading-7 outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10 sm:min-h-[390px]',
                  isArabic && draft && 'text-right font-arabic',
                )}
                dir={isArabic && draft ? 'rtl' : 'ltr'}
              />
              {isGenerating && <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-card/80 backdrop-blur-sm"><div className="flex flex-col items-center gap-3"><Loader2 className="size-8 animate-spin text-primary" /><p className="text-sm font-medium text-muted-foreground">{t('form.post.crafting')}</p></div></div>}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!draft} onClick={copyDraft} suppressHydrationWarning className={cn('inline-flex h-10 items-center gap-2 rounded-xl border border-border/70 px-3.5 text-sm font-medium transition hover:bg-muted disabled:pointer-events-none disabled:opacity-40', copied && 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400')}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? t('form.common.copied') : t('form.common.copy')}
              </button>
              <button type="button" disabled={!draft || !postId} onClick={() => updatePostSchedule('draft')} suppressHydrationWarning className="inline-flex h-10 items-center gap-2 rounded-xl border border-border/70 px-3.5 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40">
                <Save className="size-4" />{postId ? t('form.common.saveDraft') : t('form.common.save')}
              </button>
              <button type="button" disabled={!draft || !postId || !scheduledFor} onClick={() => updatePostSchedule('scheduled')} suppressHydrationWarning className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary/10 px-3.5 text-sm font-medium text-primary transition hover:bg-primary/15 disabled:pointer-events-none disabled:opacity-40">
                <CalendarDays className="size-4" />{t('form.post.schedule')}
              </button>
              <button type="button" disabled={!draft || isGenerating} onClick={generatePost} suppressHydrationWarning className="inline-flex h-10 items-center gap-2 rounded-xl border border-border/70 px-3.5 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40">
                <RefreshCw className={cn('size-4', isGenerating && 'animate-spin')} />{t('form.common.regenerate')}
              </button>
            </div>

            <div className="grid gap-2 rounded-2xl border border-border/70 bg-muted/20 p-4">
              <label htmlFor="scheduled-for" className="text-sm font-semibold text-foreground">{t('form.post.scheduleDate')}</label>
              <input id="scheduled-for" type="datetime-local" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} className="h-11 rounded-xl border border-border/80 bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
              <p className="text-xs leading-relaxed text-muted-foreground">{t('form.post.scheduleHint')}</p>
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
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            suppressHydrationWarning
            className={cn(
              'inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              value === option.value
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'border border-primary/30 bg-primary/5 text-primary hover:border-primary/60 hover:bg-primary/10',
            )}
          >
            {t(option.key)}
          </button>
        ))}
      </div>
    </div>
  )
}
