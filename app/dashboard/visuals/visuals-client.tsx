'use client'

import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Check,
  Download,
  Image as ImageIcon,
  Loader2,
  Palette,
  Sparkles,
  Type,
  RotateCcw,
} from 'lucide-react'
import { useApp } from '@/components/providers'
import { resolveApiError, resolveApiWarning } from '@/lib/resolve-api-message'

const STYLES = [
  { id: 'minimalist', labelKey: 'form.visuals.style.minimalist' as const, emoji: '🤍' },
  { id: 'traditional', labelKey: 'form.visuals.style.traditional' as const, emoji: '🕌' },
  { id: 'modern', labelKey: 'form.visuals.style.modern' as const, emoji: '🏙️' },
  { id: 'luxury', labelKey: 'form.visuals.style.luxury' as const, emoji: '✨' },
] as const

const PROMPT_STARTERS = [
  {
    labelKey: 'form.visuals.starter.oliveOil' as const,
    prompt: 'Premium olive oil bottle on a warm stone pedestal with soft side lighting',
  },
  {
    labelKey: 'form.visuals.starter.pastries' as const,
    prompt: 'Fresh pastries arranged on a bright marble table with natural window light',
  },
  {
    labelKey: 'form.visuals.starter.skincare' as const,
    prompt: 'Minimal skincare bottle with olive leaves against a soft beige background',
  },
] as const

const WORKFLOW_STEPS = [
  { number: 1, key: 'form.visuals.workflow.1' },
  { number: 2, key: 'form.visuals.workflow.2' },
  { number: 3, key: 'form.visuals.workflow.3' },
] as const

const FONTS = [
  { id: 'Cairo', label: 'Cairo', sample: 'أهلاً' },
  { id: 'Amiri', label: 'Amiri', sample: 'أهلاً' },
  { id: 'sans-serif', label: 'Sans', sample: 'Hello' },
]

const FONT_SIZES = [24, 32, 40, 56, 72]

const TEXT_COLORS = [
  { id: '#ffffff', label: 'White' },
  { id: '#000000', label: 'Black' },
  { id: '#f59e0b', label: 'Gold' },
  { id: '#0e7c86', label: 'Teal' },
  { id: '#dc2626', label: 'Red' },
]

export default function VisualsClient() {
  const { t } = useApp()
  const [prompt, setPrompt] = React.useState('')
  const [style, setStyle] = React.useState('modern')
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [imageUrl, setImageUrl] = React.useState<string | null>(null)
  const [warning, setWarning] = React.useState<string | null>(null)
  const [mode, setMode] = React.useState<string | null>(null)

  // Typography overlay state
  const [overlayText, setOverlayText] = React.useState('')
  const [overlayFont, setOverlayFont] = React.useState('Cairo')
  const [overlayFontSize, setOverlayFontSize] = React.useState(40)
  const [overlayColor, setOverlayColor] = React.useState('#ffffff')
  const [overlayPosition, setOverlayPosition] = React.useState({ x: 50, y: 18 })

  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const imageRef = React.useRef<HTMLImageElement | null>(null)
  const isDragging = React.useRef(false)

  const handleGenerate = async () => {
    if (!prompt.trim()) return
    setIsGenerating(true)
    setWarning(null)

    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, style }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(resolveApiError(data, t))
      }

      setImageUrl(data.url)
      setMode(data.mode)
      const resolvedWarning = resolveApiWarning(data, t)
      if (resolvedWarning) setWarning(resolvedWarning)
    } catch (err) {
      setWarning(err instanceof Error ? err.message : t('api.error.generic'))
    } finally {
      setIsGenerating(false)
    }
  }

  // Draw the image + text overlay onto the canvas
  const drawCanvas = React.useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !imageRef.current) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = imageRef.current
    canvas.width = img.naturalWidth || 1024
    canvas.height = img.naturalHeight || 1024

    // Draw image
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

    // Draw text overlay if present
    if (overlayText.trim()) {
      const scaledFontSize = (overlayFontSize / 100) * (canvas.width / 10)
      ctx.save()
      ctx.font = `bold ${scaledFontSize}px "${overlayFont}", "Cairo", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const maxTextWidth = canvas.width * 0.82
      const lines: string[] = []
      let currentLine = ''

      for (const word of overlayText.trim().split(/\s+/)) {
        const candidate = currentLine ? `${currentLine} ${word}` : word
        if (currentLine && ctx.measureText(candidate).width > maxTextWidth) {
          lines.push(currentLine)
          currentLine = word
        } else {
          currentLine = candidate
        }
      }
      if (currentLine) lines.push(currentLine)

      const lineHeight = scaledFontSize * 1.18
      const paddingX = scaledFontSize * 0.48
      const paddingY = scaledFontSize * 0.32
      const textWidth = Math.min(
        maxTextWidth,
        Math.max(...lines.map((line) => ctx.measureText(line).width)),
      )
      const boxWidth = textWidth + paddingX * 2
      const boxHeight = lines.length * lineHeight + paddingY * 2
      const centerX = Math.min(
        canvas.width - boxWidth / 2 - 16,
        Math.max(boxWidth / 2 + 16, (overlayPosition.x / 100) * canvas.width),
      )
      const centerY = Math.min(
        canvas.height - boxHeight / 2 - 16,
        Math.max(boxHeight / 2 + 16, (overlayPosition.y / 100) * canvas.height),
      )

      ctx.fillStyle = 'rgba(3, 18, 17, 0.78)'
      ctx.beginPath()
      ctx.roundRect(
        centerX - boxWidth / 2,
        centerY - boxHeight / 2,
        boxWidth,
        boxHeight,
        scaledFontSize * 0.24,
      )
      ctx.fill()

      ctx.fillStyle = overlayColor
      ctx.direction = /[\u0600-\u06FF]/.test(overlayText) ? 'rtl' : 'ltr'
      lines.forEach((line, index) => {
        const y = centerY + (index - (lines.length - 1) / 2) * lineHeight
        ctx.fillText(line, centerX, y, maxTextWidth)
      })
      ctx.restore()
    }
  }, [overlayText, overlayFont, overlayFontSize, overlayColor, overlayPosition])

  // Redraw whenever overlay settings change
  React.useEffect(() => {
    if (imageUrl && imageRef.current?.complete) {
      drawCanvas()
    }
  }, [drawCanvas, imageUrl])

  // Load image and draw
  React.useEffect(() => {
    if (!imageUrl) return

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      imageRef.current = img
      drawCanvas()
    }
    img.src = imageUrl
  }, [imageUrl, drawCanvas])

  const moveOverlayToPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setOverlayPosition({ x, y })
  }

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!overlayText.trim()) return
    isDragging.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    moveOverlayToPointer(e)
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDragging.current) moveOverlayToPointer(e)
  }

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDragging.current = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  // Download the final composited image
  const handleDownload = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const link = document.createElement('a')
    link.download = `mena-ai-visual-${Date.now()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <>
      {/* Header */}
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{t('form.visuals.badgeStudio')}</Badge>
          <Badge variant="secondary">{t('form.page.visuals.badge')}</Badge>
        </div>
        <h1 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground">
          {t('form.page.visuals.title')}
        </h1>
        <p className="max-w-2xl text-pretty text-muted-foreground">
          {t('form.page.visuals.desc')}
        </p>
      </section>

      {warning && (
        <section className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium text-amber-800 dark:text-amber-400">
              {mode === 'demo' ? t('form.visuals.demoMode') : t('form.visuals.notice')}
            </p>
            <p className="mt-0.5 text-amber-700/80 dark:text-amber-400/70">{warning}</p>
          </div>
        </section>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(320px,390px)_minmax(0,1fr)]">
        {/* Controls Panel */}
        <div className="grid content-start gap-4">
          {/* Prompt Input */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ImageIcon className="size-4 text-primary" />
                {t('form.visuals.imagePrompt')}
              </CardTitle>
              <CardDescription>{t('form.visuals.imagePromptDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="prompt">{t('form.visuals.promptLabel')}</Label>
                <Textarea
                  id="prompt"
                  rows={4}
                  maxLength={1600}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={t('form.visuals.promptPlaceholder')}
                  className="resize-y"
                />
                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                  <span>{t('form.visuals.promptHelper')}</span>
                  <span className="shrink-0 tabular-nums">{prompt.length}/1600</span>
                </div>
              </div>

              <div className="grid gap-2">
                <Label>{t('form.visuals.promptIdeas')}</Label>
                <div className="flex flex-wrap gap-2">
                  {PROMPT_STARTERS.map((starter) => (
                    <button
                      key={starter.labelKey}
                      type="button"
                      onClick={() => setPrompt(starter.prompt)}
                      className="rounded-full border border-border bg-background/60 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-foreground"
                    >
                      {t(starter.labelKey)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Style Toggles */}
              <div className="grid gap-2">
                <Label>{t('form.visuals.style')}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {STYLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={style === s.id}
                      onClick={() => setStyle(s.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                        style === s.id
                          ? 'border-primary/70 bg-primary/10 text-primary shadow-sm'
                          : 'border-border bg-card text-muted-foreground hover:border-border hover:bg-muted'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{s.emoji}</span>
                        <span>{t(s.labelKey)}</span>
                      </span>
                      {style === s.id && <Check className="size-4" />}
                    </button>
                  ))}
                </div>
              </div>

              <p className="rounded-lg border border-border/70 bg-background/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                {t('form.visuals.autoSizeNotice')}
              </p>

              <Button
                onClick={handleGenerate}
                disabled={isGenerating || !prompt.trim()}
                className="w-full gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {t('form.visuals.generating')}
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    {t('form.visuals.generate')}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Exact promo text stays editable before and after generation. */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Type className="size-4 text-primary" />
                {t('form.visuals.typography')}
              </CardTitle>
              <CardDescription>{t('form.visuals.overlayDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
                {/* Overlay text input */}
                <div className="grid gap-2">
                  <Label htmlFor="overlay-text">{t('form.visuals.overlay')}</Label>
                  <Input
                    id="overlay-text"
                    value={overlayText}
                    onChange={(e) => setOverlayText(e.target.value)}
                    placeholder={t('form.visuals.overlayPlaceholder')}
                    maxLength={120}
                    dir="auto"
                    style={{ fontFamily: `"${overlayFont}", "Cairo", sans-serif` }}
                  />
                  <p className="text-xs text-muted-foreground">{t('form.visuals.exactTextHelper')}</p>
                </div>

                {/* Font selection */}
                <div className="grid gap-2">
                  <Label>{t('form.visuals.font')}</Label>
                  <div className="flex gap-2">
                    {FONTS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOverlayFont(f.id)}
                        aria-pressed={overlayFont === f.id}
                        className={`flex-1 rounded-lg border px-2 py-2 text-center text-sm transition-all ${
                          overlayFont === f.id
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-card text-muted-foreground hover:bg-muted'
                        }`}
                        style={{ fontFamily: `"${f.id}", sans-serif` }}
                      >
                        <span className="block text-lg leading-tight">{f.sample}</span>
                        <span className="text-[10px] opacity-70">{f.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font size */}
                <div className="grid gap-2">
                  <Label>{t('form.visuals.size')}</Label>
                  <div className="flex gap-1.5">
                    {FONT_SIZES.map((fs) => (
                      <button
                        key={fs}
                        type="button"
                        onClick={() => setOverlayFontSize(fs)}
                        aria-pressed={overlayFontSize === fs}
                        className={`flex-1 rounded-lg border py-1.5 text-xs font-medium transition-all ${
                          overlayFontSize === fs
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-card text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        {fs}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text color */}
                <div className="grid gap-2">
                  <Label>{t('form.visuals.color')}</Label>
                  <div className="flex gap-2">
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setOverlayColor(c.id)}
                        aria-pressed={overlayColor === c.id}
                        className={`size-8 rounded-full border-2 transition-all hover:scale-110 ${
                          overlayColor === c.id
                            ? 'border-primary ring-2 ring-primary/30'
                            : 'border-border'
                        }`}
                        style={{ backgroundColor: c.id }}
                        aria-label={c.label}
                      />
                    ))}
                  </div>
                </div>

                {/* Reset overlay */}
                {overlayText && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => {
                      setOverlayText('')
                      setOverlayPosition({ x: 50, y: 18 })
                    }}
                  >
                    <RotateCcw className="size-3" />
                    {t('form.visuals.resetOverlay')}
                  </Button>
                )}
            </CardContent>
          </Card>
        </div>

        {/* Canvas / Preview Panel */}
        <Card className="overflow-hidden border-border/80 bg-card/70 xl:sticky xl:top-5">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border/70 py-4">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Palette className="size-4 text-primary" />
                {t('form.visuals.previewTitle')}
              </CardTitle>
              <CardDescription className="mt-1">{t('form.visuals.previewDesc')}</CardDescription>
            </div>
            {imageUrl && !isGenerating && (
              <Button onClick={handleDownload} size="sm" className="shrink-0 gap-2">
                <Download className="size-4" />
                {t('form.visuals.download')}
              </Button>
            )}
          </CardHeader>
          <CardContent className="relative flex min-h-[420px] items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-background to-background p-3 sm:min-h-[560px] sm:p-5">
            {!imageUrl && !isGenerating && (
              <div className="flex w-full max-w-lg flex-col items-center gap-5 rounded-2xl border border-dashed border-border/80 bg-card/50 px-6 py-12 text-center sm:px-10">
                <div className="flex size-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
                  <Sparkles className="size-7 text-primary" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    {t('form.visuals.emptyTitle')}
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                    {t('form.visuals.emptyDesc')}
                  </p>
                </div>
                <div className="grid w-full gap-2 text-start sm:grid-cols-3">
                  {WORKFLOW_STEPS.map((step) => (
                    <div key={step.number} className="rounded-xl border border-border/70 bg-background/70 p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                        {t('form.visuals.workflowStep', { step: String(step.number) })}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {t(step.key)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isGenerating && (
              <div className="flex flex-col items-center gap-5 p-12">
                <div className="relative">
                  <div className="size-16 animate-spin rounded-full border-[3px] border-primary/15 border-t-primary" />
                  <Sparkles className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 text-primary" />
                </div>
                <div className="text-center">
                  <p className="font-medium text-foreground">{t('form.visuals.generating')}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{t('form.visuals.generatingDesc')}</p>
                </div>
              </div>
            )}

            {imageUrl && !isGenerating && (
              <div className="relative w-full">
                <canvas
                  ref={canvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  aria-label={t('form.visuals.previewCanvasLabel')}
                  className="block max-h-[78vh] w-full touch-none cursor-move rounded-xl object-contain"
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
