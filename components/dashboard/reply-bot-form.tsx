'use client'

import * as React from 'react'
import {
  Check,
  Copy,
  Loader2,
  MessageCircle,
  MessageSquareText,
  RefreshCw,
  Save,
  Send,
  Sparkles,
} from 'lucide-react'
import { useApp } from '@/components/providers'
import { CONTENT_LANGUAGES, REPLY_TONES } from '@/lib/form-options'
import type { TranslationKey } from '@/lib/i18n'
import { resolveApiError } from '@/lib/resolve-api-message'
import { cn } from '@/lib/utils'

export function ReplyBotForm() {
  const { t } = useApp()
  const [customerMessage, setCustomerMessage] = React.useState('')
  const [businessContext, setBusinessContext] = React.useState('')
  const [tone, setTone] = React.useState<string>(REPLY_TONES[0].value)
  const [language, setLanguage] = React.useState<string>(CONTENT_LANGUAGES[0].value)
  const [replies, setReplies] = React.useState<string[]>([])
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [error, setError] = React.useState('')
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null)
  const [savedIndex, setSavedIndex] = React.useState<number | null>(null)

  const languageCode =
    CONTENT_LANGUAGES.find((l) => l.value === language)?.code ?? 'ar'

  const customerPlaceholder =
    languageCode === 'ar'
      ? t('form.reply.customerPlaceholder.ar')
      : languageCode === 'fr'
        ? t('form.reply.customerPlaceholder.fr')
        : t('form.reply.customerPlaceholder.en')

  const toneLabel = REPLY_TONES.find((item) => item.value === tone)?.key ?? REPLY_TONES[0].key
  const languageLabel =
    CONTENT_LANGUAGES.find((item) => item.value === language)?.key ?? CONTENT_LANGUAGES[0].key

  const generateReplies = React.useCallback(async () => {
    if (!customerMessage.trim()) return
    setError('')
    setReplies([])
    setIsGenerating(true)
    setCopiedIndex(null)
    setSavedIndex(null)

    try {
      const response = await fetch('/api/generate-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerMessage,
          tone,
          language,
          businessContext,
          count: 3,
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

      setReplies(data.replies)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('api.error.generateReplyFailed'))
    } finally {
      setIsGenerating(false)
    }
  }, [businessContext, customerMessage, language, t, tone])

  const copyReply = React.useCallback(async (text: string, index: number) => {
    await navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }, [])

  const saveToInbox = React.useCallback(
    async (reply: string, index: number) => {
      try {
        const response = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: 'Unknown Customer',
            customerMessage,
            aiReply: reply,
            channel: 'manual',
          }),
        })

        if (response.ok) {
          setSavedIndex(index)
          setTimeout(() => setSavedIndex(null), 3000)
        }
      } catch {
        // optional save
      }
    },
    [customerMessage],
  )

  const isArabic = language === 'Arabic'

  return (
    <div className="grid gap-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-2xl border border-border/50 bg-card shadow-sm">
          <div className="border-b border-border/50 p-5">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-500/5">
                <MessageCircle className="size-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">{t('form.reply.customerMessage')}</h3>
                <p className="text-xs text-muted-foreground">{t('form.reply.customerMessageHint')}</p>
              </div>
            </div>
          </div>
          <div className="p-5">
            <textarea
              value={customerMessage}
              suppressHydrationWarning
              onChange={(e) => setCustomerMessage(e.target.value)}
              placeholder={customerPlaceholder}
              className="min-h-[160px] w-full resize-none rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed outline-none transition-all placeholder:text-muted-foreground/50 focus:border-primary focus:ring-4 focus:ring-primary/10"
              dir={isArabic ? 'rtl' : 'ltr'}
            />

            <div className="mt-4 grid gap-2">
              <label className="text-sm font-medium text-foreground">
                {t('form.reply.businessContext')}{' '}
                <span className="font-normal text-muted-foreground">({t('form.common.optional')})</span>
              </label>
              <input
                value={businessContext}
                suppressHydrationWarning
                onChange={(e) => setBusinessContext(e.target.value)}
                placeholder="e.g., Cake is 250 EGP, free delivery above 500..."
                className="h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border/50 bg-card shadow-sm">
          <div className="border-b border-border/50 p-5">
            <h3 className="font-medium text-foreground">{t('form.reply.settings')}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{t('form.reply.settingsHint')}</p>
          </div>
          <div className="grid gap-5 p-5">
            <OptionChips
              label={t('form.post.tone')}
              value={tone}
              options={REPLY_TONES}
              onChange={setTone}
              t={t}
            />
            <OptionChips
              label={t('form.post.language')}
              value={language}
              options={CONTENT_LANGUAGES}
              onChange={setLanguage}
              t={t}
            />

            <button
              type="button"
              onClick={generateReplies}
              disabled={isGenerating || !customerMessage.trim()}
              suppressHydrationWarning
              className={cn(
                'inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-medium shadow-md transition-all',
                'bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-primary/20',
                'hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0',
                'disabled:opacity-50 disabled:pointer-events-none disabled:shadow-none',
              )}
            >
              {isGenerating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {isGenerating ? t('form.reply.generating') : t('form.reply.generate')}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <span className="mt-0.5 shrink-0">⚠️</span>
          {error}
        </div>
      )}

      {isGenerating && (
        <div className="flex flex-col items-center gap-4 py-12">
          <div className="relative">
            <div className="size-16 rounded-full border-2 border-primary/20" />
            <div className="absolute inset-0 size-16 animate-spin rounded-full border-2 border-transparent border-t-primary" />
            <MessageSquareText className="absolute inset-0 m-auto size-6 text-primary" />
          </div>
          <div className="text-center">
            <p className="font-medium text-foreground">{t('form.reply.crafting')}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t('form.reply.craftingHint', {
                language: t(languageLabel),
                tone: t(toneLabel).toLowerCase(),
              })}
            </p>
          </div>
        </div>
      )}

      {replies.length > 0 && !isGenerating && (
        <div className="grid gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-lg font-semibold text-foreground">
              {t('form.reply.suggested')}
            </h3>
            <button
              type="button"
              onClick={generateReplies}
              disabled={isGenerating}
              suppressHydrationWarning
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted-foreground transition-all hover:bg-muted hover:text-foreground"
            >
              <RefreshCw className="size-3" />
              {t('form.common.regenerate')}
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {replies.map((reply, index) => (
              <div
                key={index}
                className="group relative flex flex-col rounded-2xl border border-border/50 bg-card shadow-sm transition-all duration-300 hover:shadow-md hover:border-border hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between border-b border-border/50 px-5 py-3">
                  <span className="inline-flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t('form.common.chars', { count: String(reply.length) })}
                  </span>
                </div>

                <div className="flex-1 p-5">
                  <p
                    className={cn(
                      'text-sm leading-relaxed text-foreground',
                      isArabic && 'text-right font-arabic',
                    )}
                    dir={isArabic ? 'rtl' : 'ltr'}
                  >
                    {reply}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 border-t border-border/50 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => copyReply(reply, index)}
                    suppressHydrationWarning
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all',
                      copiedIndex === index
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {copiedIndex === index ? (
                      <Check className="size-3" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                    {copiedIndex === index ? t('form.common.copied') : t('form.common.copy')}
                  </button>
                  <button
                    type="button"
                    onClick={() => saveToInbox(reply, index)}
                    suppressHydrationWarning
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all',
                      savedIndex === index
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {savedIndex === index ? (
                      <Check className="size-3" />
                    ) : (
                      <Save className="size-3" />
                    )}
                    {savedIndex === index ? t('form.reply.saved') : t('form.reply.saveInbox')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {replies.length === 0 && !isGenerating && !error && (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border/80 bg-muted/20 py-16">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5">
            <Send className="size-6 text-primary/60" />
          </div>
          <div className="text-center">
            <p className="font-medium text-foreground">{t('form.reply.emptyTitle')}</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t('form.reply.emptyDesc')}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function OptionChips({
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
