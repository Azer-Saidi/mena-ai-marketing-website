'use client'

import * as React from 'react'
import { CalendarDays, Check, Copy, Loader2, RefreshCw, Save, Sparkles, Wand2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const platforms = ['Instagram', 'Facebook', 'WhatsApp Status']
const tones = ['Professional', 'Friendly', 'Witty', 'Persuasive', 'Promotional']
const lengths = ['Short', 'Medium', 'Long']
const languages = ['Arabic', 'English']
const dialects = ['Egyptian', 'Khaleeji', 'Maghrebi', 'Levantine']

export function PostGeneratorForm() {
  const [platform, setPlatform] = React.useState(platforms[0])
  const [tone, setTone] = React.useState(tones[1])
  const [length, setLength] = React.useState(lengths[1])
  const [language, setLanguage] = React.useState(languages[0])
  const [dialect, setDialect] = React.useState(dialects[0])
  const [topic, setTopic] = React.useState('')
  const [audience, setAudience] = React.useState('')
  const [draft, setDraft] = React.useState('')
  const [status, setStatus] = React.useState('')
  const [postId, setPostId] = React.useState<string | null>(null)
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [error, setError] = React.useState('')
  const [copied, setCopied] = React.useState(false)

  const generatePost = React.useCallback(async () => {
    setError('')
    setStatus('')
    setPostId(null)
    setIsGenerating(true)

    try {
      const response = await fetch('/api/generate-post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          platform,
          tone,
          length,
          language,
          dialect,
          topic,
          audience,
        }),
      })

      const data = await response.json()

      if (response.status === 429 && data.error?.startsWith('Too many requests')) {
        setError("You're generating requests too quickly — please wait a few seconds.")
        return
      }

      if (!response.ok) {
        throw new Error(data.error || 'Unable to generate a post.')
      }

      setDraft(data.text)
      setPostId(data.id)
      setStatus(
        data.mode === 'demo'
          ? 'Generated in demo mode. Check your AI provider key/model for live output.'
          : data.saved
            ? 'Generated and saved.'
            : 'Generated, but not saved.',
      )

      if (data.warning) setError(data.warning)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate a post.')
    } finally {
      setIsGenerating(false)
    }
  }, [audience, dialect, language, length, platform, tone, topic])

  const copyDraft = React.useCallback(async () => {
    if (!draft) return
    await navigator.clipboard.writeText(draft)
    setCopied(true)
    setStatus('Copied to clipboard.')
    setTimeout(() => setCopied(false), 2000)
  }, [draft])

  const saveToCalendar = React.useCallback(async () => {
    if (!draft) return
    setError('')
    try {
      const response = await fetch('/api/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: topic || 'Untitled Post',
          content: draft,
          platform: platform.toLowerCase().replace(' ', '_'),
          status: 'draft',
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save to calendar.')
      }
      setStatus('Saved to calendar!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save to calendar.')
    }
  }, [draft, platform, topic])

  return (
    <section id="post-generator" className="scroll-mt-20">
      {/* Section header */}
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5">
            <Wand2 className="size-5 text-primary" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground">AI Post Generator</h2>
            <p className="text-sm text-muted-foreground">
              Create localized social content in seconds
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)]">
        {/* Input panel */}
        <div className="rounded-2xl border border-border/50 bg-card shadow-sm">
          <div className="border-b border-border/50 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary ring-1 ring-inset ring-primary/20">
                <Sparkles className="size-3" />
                AI Powered
              </span>
              <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:text-emerald-400">
                Connected to API
              </span>
            </div>
          </div>

          <div className="p-5">
            <div className="grid gap-5" suppressHydrationWarning>
              {/* Topic */}
              <div className="grid gap-2">
                <label htmlFor="topic" className="text-sm font-medium text-foreground">
                  Topic or offer <span className="text-destructive">*</span>
                </label>
                <input
                  id="topic"
                  value={topic}
                  suppressHydrationWarning
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Ramadan dessert box, summer sale, new service..."
                  className="h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>

              {/* Audience */}
              <div className="grid gap-2">
                <label htmlFor="audience" className="text-sm font-medium text-foreground">
                  Target audience
                </label>
                <input
                  id="audience"
                  value={audience}
                  suppressHydrationWarning
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="Busy parents in Cairo, boutique shoppers in Dubai..."
                  className="h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>

              {/* Selectors row */}
              <div className="grid gap-4 sm:grid-cols-2">
                <ChipSelect
                  label="Platform"
                  value={platform}
                  options={platforms}
                  onChange={setPlatform}
                />
                <ChipSelect
                  label="Tone"
                  value={tone}
                  options={tones}
                  onChange={setTone}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <ChipSelect
                  label="Length"
                  value={length}
                  options={lengths}
                  onChange={setLength}
                />
                <ChipSelect
                  label="Language"
                  value={language}
                  options={languages}
                  onChange={setLanguage}
                />
                {language === 'Arabic' && (
                  <ChipSelect
                    label="Dialect"
                    value={dialect}
                    options={dialects}
                    onChange={setDialect}
                  />
                )}
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  <span className="mt-0.5 shrink-0">⚠️</span>
                  {error}
                </div>
              )}

              {/* Status */}
              {status && !error && (
                <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-primary">
                  <Check className="mt-0.5 size-4 shrink-0" />
                  {status}
                </div>
              )}

              {/* Generate button */}
              <button
                type="button"
                onClick={generatePost}
                disabled={isGenerating || !topic.trim()}
                suppressHydrationWarning
                className={cn(
                  'inline-flex h-11 w-fit items-center gap-2 rounded-xl px-6 text-sm font-medium shadow-md transition-all',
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
                {isGenerating ? 'Generating...' : 'Generate draft'}
              </button>
            </div>
          </div>
        </div>

        {/* Output panel */}
        <div className="rounded-2xl border border-border/50 bg-card shadow-sm">
          <div className="border-b border-border/50 p-5">
            <h3 className="font-medium text-foreground">Generated Draft</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {postId ? `Saved • ID: ${postId}` : 'Your AI-generated post will appear here'}
            </p>
          </div>

          <div className="p-5">
            <div className="grid gap-4">
              {/* Draft output */}
              <div className="relative">
                <textarea
                  value={draft}
                  suppressHydrationWarning
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="✨ Click 'Generate draft' to create your post..."
                  className={cn(
                    'min-h-[280px] w-full resize-none rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed outline-none transition-all',
                    'placeholder:text-muted-foreground/50 focus:border-primary focus:ring-4 focus:ring-primary/10',
                    draft && language === 'Arabic' && 'text-right font-arabic',
                  )}
                  dir={draft && language === 'Arabic' ? 'rtl' : 'ltr'}
                />
                {isGenerating && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-card/80 backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-3">
                      <div className="relative">
                        <div className="size-12 rounded-full border-2 border-primary/20" />
                        <div className="absolute inset-0 size-12 animate-spin rounded-full border-2 border-transparent border-t-primary" />
                      </div>
                      <p className="text-sm font-medium text-muted-foreground">
                        Crafting your post...
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action buttons */}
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
                  {copied ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button
                  type="button"
                  disabled={!draft}
                  suppressHydrationWarning
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3.5 text-sm font-medium text-muted-foreground transition-all hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Save className="size-3.5" />
                  {postId ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  disabled={!draft}
                  onClick={() => saveToCalendar()}
                  suppressHydrationWarning
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3.5 text-sm font-medium text-primary transition-all hover:bg-primary/10 hover:text-primary disabled:opacity-40 disabled:pointer-events-none"
                >
                  <CalendarDays className="size-3.5" />
                  Save to Calendar
                </button>
                <button
                  type="button"
                  disabled={!draft || isGenerating}
                  onClick={generatePost}
                  suppressHydrationWarning
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3.5 text-sm font-medium text-muted-foreground transition-all hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:pointer-events-none"
                >
                  <RefreshCw className={cn('size-3.5', isGenerating && 'animate-spin')} />
                  Regenerate
                </button>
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
}: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            suppressHydrationWarning
            className={cn(
              'inline-flex h-8 items-center rounded-lg px-3 text-xs font-medium transition-all duration-200',
              value === option
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'bg-muted/80 text-muted-foreground hover:bg-muted hover:text-foreground ring-1 ring-inset ring-border/50',
            )}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}
