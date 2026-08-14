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
import {
  Download,
  Image as ImageIcon,
  Loader2,
  Palette,
  Sparkles,
  Type,
  X,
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

const SIZES = [
  { id: 'square', labelKey: 'form.visuals.size.square' as const, ratio: '1:1' },
  { id: 'portrait', labelKey: 'form.visuals.size.portrait' as const, ratio: '3:4' },
  { id: 'landscape', labelKey: 'form.visuals.size.landscape' as const, ratio: '4:3' },
  { id: 'story', labelKey: 'form.visuals.size.story' as const, ratio: '9:16' },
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
  const [size, setSize] = React.useState('square')
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [imageUrl, setImageUrl] = React.useState<string | null>(null)
  const [warning, setWarning] = React.useState<string | null>(null)
  const [mode, setMode] = React.useState<string | null>(null)

  // Typography overlay state
  const [overlayText, setOverlayText] = React.useState('')
  const [overlayFont, setOverlayFont] = React.useState('Cairo')
  const [overlayFontSize, setOverlayFontSize] = React.useState(40)
  const [overlayColor, setOverlayColor] = React.useState('#ffffff')
  const [overlayPosition, setOverlayPosition] = React.useState({ x: 50, y: 80 }) // percentage
  const [showOverlayControls, setShowOverlayControls] = React.useState(false)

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
        body: JSON.stringify({ prompt, style, size }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(resolveApiError(data, t))
      }

      setImageUrl(data.url)
      setMode(data.mode)
      const resolvedWarning = resolveApiWarning(data, t)
      if (resolvedWarning) setWarning(resolvedWarning)
      setShowOverlayControls(true)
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
      const x = (overlayPosition.x / 100) * canvas.width
      const y = (overlayPosition.y / 100) * canvas.height

      // Scale font size relative to canvas
      const scaledFontSize = (overlayFontSize / 100) * (canvas.width / 10)

      ctx.save()
      ctx.font = `bold ${scaledFontSize}px "${overlayFont}", "Cairo", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      // Text shadow for readability
      ctx.shadowColor = 'rgba(0,0,0,0.6)'
      ctx.shadowBlur = scaledFontSize * 0.15
      ctx.shadowOffsetX = 2
      ctx.shadowOffsetY = 2

      // Draw text background pill
      const metrics = ctx.measureText(overlayText)
      const textWidth = metrics.width
      const textHeight = scaledFontSize * 1.2
      const padding = scaledFontSize * 0.4
      const pillX = x - textWidth / 2 - padding
      const pillY = y - textHeight / 2 - padding / 2
      const pillW = textWidth + padding * 2
      const pillH = textHeight + padding
      const radius = scaledFontSize * 0.25

      ctx.shadowColor = 'transparent'
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.beginPath()
      ctx.roundRect(pillX, pillY, pillW, pillH, radius)
      ctx.fill()

      // Draw text
      ctx.shadowColor = 'rgba(0,0,0,0.5)'
      ctx.shadowBlur = scaledFontSize * 0.1
      ctx.fillStyle = overlayColor
      ctx.direction = /[\u0600-\u06FF]/.test(overlayText) ? 'rtl' : 'ltr'
      ctx.fillText(overlayText, x, y)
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

  // Handle canvas click for text positioning
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas || !overlayText.trim()) return

    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setOverlayPosition({ x, y })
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
          {t('form.page.visuals.desc')} {t('form.visuals.clickToReposition')}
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

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* Controls Panel */}
        <div className="grid gap-4 content-start">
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
                <Input
                  id="prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={t('form.visuals.promptPlaceholder')}
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                />
              </div>

              {/* Style Toggles */}
              <div className="grid gap-2">
                <Label>{t('form.visuals.style')}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {STYLES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setStyle(s.id)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                        style === s.id
                          ? 'border-primary bg-primary/10 text-primary shadow-sm'
                          : 'border-border bg-card text-muted-foreground hover:border-border hover:bg-muted'
                      }`}
                    >
                      <span>{s.emoji}</span>
                      <span>{t(s.labelKey)}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Selection */}
              <div className="grid gap-2">
                <Label>{t('form.visuals.size')}</Label>
                <div className="flex flex-wrap gap-2">
                  {SIZES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSize(s.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                        size === s.id
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-card text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      {t(s.labelKey)} ({s.ratio})
                    </button>
                  ))}
                </div>
              </div>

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

          {/* Typography Controls — visible after image generation */}
          {showOverlayControls && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Type className="size-4 text-primary" />
                  {t('form.visuals.typography')}
                </CardTitle>
                <CardDescription>{t('form.visuals.clickToReposition')}</CardDescription>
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
                    dir="auto"
                    style={{ fontFamily: `"${overlayFont}", "Cairo", sans-serif` }}
                  />
                </div>

                {/* Font selection */}
                <div className="grid gap-2">
                  <Label>{t('form.visuals.font')}</Label>
                  <div className="flex gap-2">
                    {FONTS.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setOverlayFont(f.id)}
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
                        onClick={() => setOverlayFontSize(fs)}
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
                        onClick={() => setOverlayColor(c.id)}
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
                      setOverlayPosition({ x: 50, y: 80 })
                    }}
                  >
                    <RotateCcw className="size-3" />
                    {t('form.visuals.resetOverlay')}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Canvas / Preview Panel */}
        <Card className="overflow-hidden">
          <CardContent className="relative flex min-h-[500px] items-center justify-center p-0">
            {!imageUrl && !isGenerating && (
              <div className="flex flex-col items-center gap-4 p-12 text-center">
                <div className="flex size-20 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5">
                  <Palette className="size-9 text-primary" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    {t('form.visuals.emptyTitle')}
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    {t('form.visuals.emptyDesc')}
                  </p>
                </div>
              </div>
            )}

            {isGenerating && (
              <div className="flex flex-col items-center gap-4 p-12">
                <div className="relative">
                  <div className="size-20 animate-spin rounded-2xl border-4 border-primary/20 border-t-primary" />
                  <Sparkles className="absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-primary" />
                </div>
                <div className="text-center">
                  <p className="font-medium text-foreground">{t('form.visuals.generating')}</p>
                </div>
              </div>
            )}

            {imageUrl && !isGenerating && (
              <div className="relative w-full">
                <canvas
                  ref={canvasRef}
                  onClick={handleCanvasClick}
                  className="w-full cursor-crosshair"
                  style={{ display: 'block' }}
                />
                {/* Download button */}
                <div className="absolute right-3 top-3 flex gap-2">
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 rounded-xl bg-black/60 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition-all hover:bg-black/80"
                  >
                    <Download className="size-4" />
                    {t('form.visuals.download')}
                  </button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
