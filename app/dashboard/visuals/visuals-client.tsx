'use client'

import * as React from 'react'
import NextImage from 'next/image'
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
import { getExportSize, getOfferExpiryStatus } from '@/lib/visuals/rules.mjs'
import type { VisualRatio } from '@/lib/visuals/rules.mjs'

const RATIOS: Array<{ id: VisualRatio; label: string; ratio: string }> = [
  { id: 'square', label: '1:1 · Feed', ratio: '1 / 1' },
  { id: 'portrait', label: '4:5 · Instagram / Facebook', ratio: '4 / 5' },
  { id: 'story', label: '9:16 · Stories / WhatsApp Status', ratio: '9 / 16' },
]

const TEMPLATES = [
  { id: 'promo', title: 'Promo', positions: { square: { x: 50, y: 16 }, portrait: { x: 50, y: 14 }, story: { x: 50, y: 18 } } },
  { id: 'new-product', title: 'New product', positions: { square: { x: 50, y: 78 }, portrait: { x: 50, y: 80 }, story: { x: 50, y: 76 } } },
  { id: 'announcement', title: 'Announcement', positions: { square: { x: 50, y: 50 }, portrait: { x: 50, y: 45 }, story: { x: 50, y: 50 } } },
  { id: 'testimonial', title: 'Testimonial', positions: { square: { x: 50, y: 72 }, portrait: { x: 50, y: 75 }, story: { x: 50, y: 70 } } },
] as const

type Design = { text: string; font: string; size: number; color: string; x: number; y: number; background: string }

function contrastRatio(foreground: string, background: string) {
  const luminance = (hex: string) => {
    const channels = hex.match(/[\da-f]{2}/gi)?.slice(0, 3).map((value) => parseInt(value, 16) / 255) ?? [1, 1, 1]
    const [r, g, b] = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const a = luminance(foreground)
  const b = luminance(background)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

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
  { id: 'Cairo', label: 'Cairo', sample: '\u0645\u0631\u062d\u0628\u0627' },
  { id: 'Amiri', label: 'Amiri', sample: '\u0645\u0631\u062d\u0628\u0627' },
  { id: 'sans-serif', label: 'Sans', sample: '\u0645\u0631\u062d\u0628\u0627' },
]

const FONT_SIZES = [24, 32, 40, 56, 72]

const TEXT_COLORS = [
  { id: '#ffffff', label: 'White' },
  { id: '#000000', label: 'Black' },
  { id: '#f59e0b', label: 'Gold' },
  { id: '#0e7c86', label: 'Teal' },
  { id: '#dc2626', label: 'Red' },
]

export default function VisualsClient({ accountKey }: { accountKey: string }) {
  const { t, lang } = useApp()
  const local = (en: string, ar: string, fr: string) => lang === 'ar' ? ar : lang === 'fr' ? fr : en
  const [prompt, setPrompt] = React.useState('')
  const [style, setStyle] = React.useState('modern')
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [imageUrl, setImageUrl] = React.useState<string | null>(null)
  const [warning, setWarning] = React.useState<string | null>(null)
  const [mode, setMode] = React.useState<string | null>(null)
  const [ratio, setRatio] = React.useState<VisualRatio>('square')
  const [imageSource, setImageSource] = React.useState<'scene' | 'photo'>('scene')
  const [uploadedPhoto, setUploadedPhoto] = React.useState<string | null>(null)
  const [variations, setVariations] = React.useState<string[]>([])
  const [remaining, setRemaining] = React.useState<number | null>(null)
  const [quotaLimit, setQuotaLimit] = React.useState<number | null>(null)
  const [catalogProducts, setCatalogProducts] = React.useState<Array<{ id: string; name: string }>>([])
  const [selectedProduct, setSelectedProduct] = React.useState('')
  const [offerText, setOfferText] = React.useState('')
  const [offerEndDate, setOfferEndDate] = React.useState('')
  const [backgroundStyle, setBackgroundStyle] = React.useState<'pill' | 'none' | 'shadow'>('pill')
  const [altText, setAltText] = React.useState('')
  const [template, setTemplate] = React.useState('promo')
  const [logo, setLogo] = React.useState<string | null>(null)
  const [brandColor, setBrandColor] = React.useState('#4db59e')
  const [approvedFonts, setApprovedFonts] = React.useState<string[]>(FONTS.map((font) => font.id))
  const [logoPosition, setLogoPosition] = React.useState('top-left')
  const [logoLocked, setLogoLocked] = React.useState(false)
  const [history, setHistory] = React.useState<Design[]>([])
  const [future, setFuture] = React.useState<Design[]>([])
  const [makeFour, setMakeFour] = React.useState(false)
  const [exportFormat, setExportFormat] = React.useState<'png' | 'jpeg'>('png')
  const [savedVisuals, setSavedVisuals] = React.useState<Array<{ image: string; alt: string; savedAt: string; width: number; height: number }>>([])
  const brandKitStorageKey = `mena-ai-visual-brand-kit-${accountKey}`
  const libraryStorageKey = `mena-ai-visual-library-${accountKey}`

  // Typography overlay state
  const [overlayText, setOverlayText] = React.useState('')
  const [overlayFont, setOverlayFont] = React.useState('Cairo')
  const [overlayFontSize, setOverlayFontSize] = React.useState(40)
  const [overlayColor, setOverlayColor] = React.useState('#ffffff')
  const [overlayPosition, setOverlayPosition] = React.useState({ x: 50, y: 18 })

  React.useEffect(() => {
    fetch('/api/generate-image').then((res) => res.ok ? res.json() : null).then((data) => {
      if (data && typeof data.remaining === 'number') { setRemaining(data.remaining); setQuotaLimit(data.limit) }
    }).catch(() => undefined)
    fetch('/api/products').then((res) => res.ok ? res.json() : null).then((data) => {
      if (Array.isArray(data?.products)) setCatalogProducts(data.products.map((p: { id: string; name: string }) => ({ id: p.id, name: p.name })))
    }).catch(() => undefined)
    const storageTimer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(brandKitStorageKey)
        if (saved) { const kit = JSON.parse(saved); setLogo(kit.logo ?? null); setBrandColor(kit.color ?? '#4db59e'); setLogoPosition(kit.logoPosition ?? 'top-left'); setLogoLocked(kit.logoLocked ?? false); if (Array.isArray(kit.fonts)) setApprovedFonts(kit.fonts) }
        const library = localStorage.getItem(libraryStorageKey)
        if (library) setSavedVisuals(JSON.parse(library))
      } catch { /* ignore corrupt local settings */ }
    }, 0)
    return () => window.clearTimeout(storageTimer)
  }, [brandKitStorageKey, libraryStorageKey])

  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const imageRef = React.useRef<HTMLImageElement | null>(null)
  const logoRef = React.useRef<HTMLImageElement | null>(null)
  const isDragging = React.useRef(false)

  const currentDesign = React.useCallback((): Design => ({ text: overlayText, font: overlayFont, size: overlayFontSize, color: overlayColor, x: overlayPosition.x, y: overlayPosition.y, background: backgroundStyle }), [overlayText, overlayFont, overlayFontSize, overlayColor, overlayPosition, backgroundStyle])
  const overlayContrast = backgroundStyle === 'none' ? null : contrastRatio(overlayColor, backgroundStyle === 'pill' ? '#0b1816' : '#000000')
  const saveHistory = React.useCallback(() => { setHistory((items) => [...items.slice(-19), currentDesign()]); setFuture([]) }, [currentDesign])
  const restoreDesign = React.useCallback((design: Design) => { setOverlayText(design.text); setOverlayFont(design.font); setOverlayFontSize(design.size); setOverlayColor(design.color); setOverlayPosition({ x: design.x, y: design.y }); setBackgroundStyle(design.background as 'pill' | 'none' | 'shadow') }, [])
  const undo = () => { const previous = history.at(-1); if (!previous) return; setFuture((items) => [currentDesign(), ...items]); restoreDesign(previous); setHistory((items) => items.slice(0, -1)) }
  const redo = () => { const next = future[0]; if (!next) return; setHistory((items) => [...items, currentDesign()]); restoreDesign(next); setFuture((items) => items.slice(1)) }

  const handleGenerate = async () => {
    if (imageSource === 'photo' && uploadedPhoto) {
      setImageUrl(uploadedPhoto)
      setVariations([uploadedPhoto])
      setAltText(prompt.trim() || selectedProduct || 'Product photo')
      return
    }
    if (!prompt.trim() || remaining === 0) return
    setIsGenerating(true)
    setWarning(null)

    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: `${prompt}. Negative instruction: no text, no logos, no brand names, no labels.`, style, variations: makeFour ? 4 : 1 }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(resolveApiError(data, t))
      }

      setImageUrl(data.url)
      setVariations(Array.isArray(data.urls) ? data.urls : [data.url])
      if (typeof data.remaining === 'number') setRemaining(data.remaining)
      if (typeof data.limit === 'number') setQuotaLimit(data.limit)
      setAltText(prompt.trim())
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
  const drawCanvas = React.useCallback((showEditorHandles?: boolean) => {
    const canvas = canvasRef.current
    if (!canvas || !imageRef.current) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = imageRef.current
    const exportSize = getExportSize(ratio)
    canvas.width = exportSize.width
    canvas.height = exportSize.height

    // Draw image
    const scale = Math.max(canvas.width / img.width, canvas.height / img.height)
    const cropWidth = canvas.width / scale
    const cropHeight = canvas.height / scale
    ctx.drawImage(img, (img.width - cropWidth) / 2, (img.height - cropHeight) / 2, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height)

    // Draw text overlay if present
    if (overlayText.trim()) {
      const scaledFontSize = overlayFontSize * (canvas.width / 1080)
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

      if (backgroundStyle === 'pill') {
        ctx.fillStyle = 'rgba(3, 18, 17, 0.82)'
        ctx.beginPath()
        ctx.roundRect(centerX - boxWidth / 2, centerY - boxHeight / 2, boxWidth, boxHeight, scaledFontSize * 0.24)
        ctx.fill()
      } else if (backgroundStyle === 'shadow') {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.95)'
        ctx.shadowBlur = scaledFontSize * 0.3
      }

      ctx.fillStyle = overlayColor
      ctx.direction = /[\u0600-\u06FF]/.test(overlayText) || lang === 'ar' ? 'rtl' : 'ltr'
      lines.forEach((line, index) => {
        const y = centerY + (index - (lines.length - 1) / 2) * lineHeight
        ctx.fillText(line, centerX, y, maxTextWidth)
      })
      ctx.shadowBlur = 0
      if (showEditorHandles !== false) {
        ctx.strokeStyle = brandColor
        ctx.lineWidth = Math.max(2, canvas.width / 540)
        ctx.setLineDash([canvas.width / 180, canvas.width / 180])
        ctx.strokeRect(centerX - boxWidth / 2, centerY - boxHeight / 2, boxWidth, boxHeight)
        ctx.setLineDash([])
        ctx.fillStyle = brandColor
        ctx.beginPath(); ctx.arc(centerX + boxWidth / 2, centerY - boxHeight / 2, Math.max(7, canvas.width / 90), 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()
    }
    if (logoRef.current) {
      const brandLogo = logoRef.current
      const width = canvas.width * 0.18
      const height = width * brandLogo.height / brandLogo.width
      const x = logoPosition.endsWith('right') ? canvas.width - width - canvas.width * 0.05 : canvas.width * 0.05
      const y = logoPosition.startsWith('bottom') ? canvas.height - height - canvas.height * 0.05 : canvas.height * 0.05
      ctx.drawImage(brandLogo, x, y, width, height)
    }
  }, [overlayText, overlayFont, overlayFontSize, overlayColor, overlayPosition, ratio, backgroundStyle, logoPosition, brandColor, lang])

  React.useEffect(() => {
    if (!logo) { logoRef.current = null; return }
    if (logoRef.current?.src === new URL(logo, document.baseURI).href) return
    logoRef.current = null
    const image = new Image()
    image.onload = () => { logoRef.current = image; if (imageRef.current) drawCanvas() }
    image.src = logo
  }, [logo, drawCanvas])

  // Redraw whenever overlay settings change
  React.useEffect(() => {
    if (imageUrl && imageRef.current?.complete) {
      drawCanvas()
    }
  }, [drawCanvas, imageUrl, ratio])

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
  }, [imageUrl, drawCanvas, ratio])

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
    saveHistory()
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

    drawCanvas(false)
    const link = document.createElement('a')
    link.download = `mena-ai-visual-${Date.now()}.${exportFormat === 'png' ? 'png' : 'jpg'}`
    link.href = canvas.toDataURL(exportFormat === 'png' ? 'image/png' : 'image/jpeg', 0.94)
    link.click()
    drawCanvas()
  }

  const saveToLibrary = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      drawCanvas(false)
      const image = canvas.toDataURL('image/png')
      drawCanvas()
      const items = [{ image, alt: altText, savedAt: new Date().toISOString(), width: canvas.width, height: canvas.height }, ...savedVisuals].slice(0, 10)
      localStorage.setItem(libraryStorageKey, JSON.stringify(items))
      setSavedVisuals(items)
      setWarning('Saved to this browser’s local library. It is not synced to your account yet.')
    } catch { setWarning('Could not save in this browser. Download the image to keep a copy.') }
  }

  const handoffToPostGenerator = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawCanvas(false)
    const image = canvas.toDataURL('image/png')
    drawCanvas()
    sessionStorage.setItem('mena-ai-visual-handoff', JSON.stringify({ topic: offerText || prompt, altText, image, ratio }))
    window.location.assign('/dashboard/post-generator?from=visual-studio')
  }

  const chooseTemplate = (selected: typeof TEMPLATES[number]) => { setTemplate(selected.id); saveHistory(); setOverlayPosition(selected.positions[ratio]) }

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

      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(320px,390px)_minmax(0,1fr)]">
        {/* Controls Panel */}
        <div className="grid min-w-0 content-start gap-4">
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
                  <span>{prompt.trim().length > 0 && prompt.trim().length < 18 ? 'Try adding the product, setting, lighting, and mood for a clearer result.' : t('form.visuals.promptHelper')}</span>
                  <span className="shrink-0 tabular-nums">{prompt.length}/1600</span>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="visual-ratio">{local('Aspect ratio', 'نسبة الأبعاد', 'Format')}</Label>
                <select id="visual-ratio" value={ratio} onChange={(e) => setRatio(e.target.value as VisualRatio)} className="h-11 rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {RATIOS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
                <p className="text-xs text-muted-foreground">{getExportSize(ratio).width} × {getExportSize(ratio).height} px · Recommended: {getExportSize(ratio).platform}</p>
              </div>

              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">{local('Product image source', 'مصدر صورة المنتج', 'Source de l’image produit')}</legend>
                <div className="grid grid-cols-2 gap-2">
                  {([{ value: 'photo', label: local('Use my product photo', 'استخدم صورة منتجي', 'Utiliser ma photo produit') }, { value: 'scene', label: local('Generate a scene', 'أنشئ مشهداً', 'Générer une scène') }] as const).map((source) => <button key={source.value} type="button" aria-pressed={imageSource === source.value} onClick={() => setImageSource(source.value)} className={`min-h-10 rounded-lg border px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${imageSource === source.value ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted'}`}>{source.label}</button>)}
                </div>
                {imageSource === 'photo' ? <div className="grid gap-2">
                  <label className="grid gap-1 text-xs text-muted-foreground">Upload a product photo <input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setUploadedPhoto(String(reader.result)); reader.readAsDataURL(file) }} className="text-sm text-foreground file:me-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2" /></label>
                  <label className="grid gap-1 text-xs text-muted-foreground">Catalog product (catalog entries currently have no photo field)<select value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"><option value="">Choose a product for alt text</option>{catalogProducts.map((product) => <option key={product.id} value={product.name}>{product.name}</option>)}</select></label>
                </div> : <p className="rounded-lg border border-primary/20 bg-primary/5 p-2 text-xs">No text, logos, brand names, or labels will be requested in the generated scene.</p>}
                <p className="text-xs text-muted-foreground">{local('Use your real product photo for accurate packaging.', 'استخدم صورة منتجك الحقيقية للحفاظ على دقة العبوة.', 'Utilisez une vraie photo pour respecter l’emballage du produit.')}</p>
              </fieldset>

              <div className="grid gap-2">
                <Label>{local('Template', 'قالب', 'Modèle')}</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{TEMPLATES.map((item) => <button key={item.id} type="button" aria-pressed={template === item.id} onClick={() => chooseTemplate(item)} className={`min-h-10 rounded-lg border px-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${template === item.id ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted'}`}>{item.title}</button>)}</div>
                <p className="text-xs text-muted-foreground">{local('Template safe area: keep key text within the center 80% of the canvas.', 'منطقة القالب الآمنة: أبقِ النص المهم ضمن ٨٠٪ من وسط الصورة.', 'Zone sûre : gardez le texte essentiel dans les 80 % centraux de l’image.')}</p>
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

              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={makeFour} onChange={(e) => setMakeFour(e.target.checked)} className="size-4 accent-primary" />{local('Generate 4 variations', 'أنشئ ٤ تنويعات', 'Générer 4 variantes')} <span className="text-xs text-muted-foreground">{local('(uses 4 generations)', '(تستهلك ٤ عمليات إنشاء)', '(consomme 4 générations)')}</span></label>
              <p className="text-xs text-muted-foreground">Negative instruction: no text, no logos, no brand names, no labels.</p>

              <Button
                onClick={handleGenerate}
                disabled={isGenerating || (imageSource === 'scene' && !prompt.trim()) || (imageSource === 'photo' && !uploadedPhoto) || (imageSource === 'scene' && remaining !== null && remaining < (makeFour ? 4 : 1))}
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
                    {t('form.visuals.generate')}{remaining !== null && <span className="ms-auto text-xs">{remaining}{quotaLimit ? ` / ${quotaLimit}` : ''} left</span>}
                  </>
                )}
              </Button>
              {remaining === 0 && <p role="status" className="text-sm text-amber-600">Monthly image quota used. Generation will be available after your plan resets.</p>}
              {remaining !== null && remaining > 0 && remaining < (makeFour ? 4 : 1) && <p role="status" className="text-sm text-amber-600">Not enough generations remaining for four variations. Turn off variations or wait for renewal.</p>}
              <button type="button" disabled className="min-h-10 rounded-lg border border-border px-3 text-sm text-muted-foreground opacity-70" aria-label="Background removal coming soon">Remove background · Coming soon</button>
            </CardContent>
          </Card>

          {/* Exact promo text stays editable before and after generation. */}
          <Card className="min-w-0 overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Type className="size-4 text-primary" />
                {t('form.visuals.typography')}
              </CardTitle>
              <CardDescription>{t('form.visuals.overlayDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="grid min-w-0 gap-4">
                {/* Overlay text input */}
                <div className="grid min-w-0 gap-3 rounded-xl border border-border/70 bg-background/30 p-3">
                  <Label htmlFor="overlay-text">{t('form.visuals.overlay')}</Label>
                <label htmlFor="offer-select" className="text-xs text-muted-foreground">{local('Approved offer', 'عرض معتمد', 'Offre approuvée')}</label>
                <select id="offer-select" disabled className="h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm opacity-70"><option>{local('No approved offers configured yet', 'لا توجد عروض معتمدة بعد', 'Aucune offre approuvée pour le moment')}</option></select>
                <p className="min-w-0 break-words text-xs leading-5 text-amber-600">{local('Offers are not stored in the current account database. Manual text below is not linked to an approved offer.', 'لا يدعم الحساب حالياً حفظ العروض المعتمدة. النص اليدوي أدناه غير مرتبط بعرض معتمد.', 'Les offres ne sont pas encore enregistrées dans la base du compte. Le texte manuel ci-dessous n’est pas lié à une offre approuvée.')}</p>
                  <Input
                    id="overlay-text"
                    value={overlayText}
                    className="min-w-0"
                    onChange={(e) => { saveHistory(); setOfferText(e.target.value); setOverlayText(e.target.value) }}
                    placeholder={t('form.visuals.overlayPlaceholder')}
                    maxLength={120}
                    dir="auto"
                    style={{ fontFamily: `"${overlayFont}", "Cairo", sans-serif` }}
                  />
                  <p className="text-xs text-muted-foreground">{t('form.visuals.exactTextHelper')}</p>
                {overlayText && <label className="grid gap-1 text-xs text-muted-foreground">Manual offer expires on (optional)<input type="date" value={offerEndDate} onChange={(e) => setOfferEndDate(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" /></label>}
                {offerEndDate && getOfferExpiryStatus(`${offerEndDate}T23:59:59`) !== 'active' && <p role="alert" className="text-xs text-amber-600">{getOfferExpiryStatus(`${offerEndDate}T23:59:59`) === 'expired' ? 'This offer has expired.' : 'This offer expires within 48 hours.'}</p>}
                </div>

                <div className="grid min-w-0 gap-2 rounded-xl border border-border/70 bg-background/30 p-3"><Label>{local('Position', 'الموضع', 'Position')}</Label><div className="grid grid-cols-3 gap-2">{([{ name: local('Top', 'أعلى', 'Haut'), y: 15 }, { name: local('Center', 'وسط', 'Centre'), y: 50 }, { name: local('Bottom', 'أسفل', 'Bas'), y: 82 }] as const).map((item) => <button key={item.name} type="button" onClick={() => { saveHistory(); setOverlayPosition({ x: 50, y: item.y }) }} className="min-h-9 rounded-lg border border-border text-sm hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{item.name}</button>)}</div><p className="text-xs text-muted-foreground">{local('Or drag the outlined text box on the preview. Keep text inside the center 80% safe area.', 'أو اسحب إطار النص في المعاينة، وأبقِ النص ضمن المنطقة الآمنة الوسطى.', 'Faites glisser le cadre dans l’aperçu et gardez le texte dans la zone centrale sûre.')}</p></div>

              <div className="grid min-w-0 gap-2 rounded-xl border border-border/70 bg-background/30 p-3"><Label>{local('Text background', 'خلفية النص', 'Fond du texte')}</Label><div className="grid grid-cols-3 gap-2">{(['none', 'pill', 'shadow'] as const).map((item) => <button key={item} type="button" aria-pressed={backgroundStyle === item} onClick={() => { saveHistory(); setBackgroundStyle(item) }} className={`min-h-9 rounded-lg border text-sm capitalize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${backgroundStyle === item ? 'border-primary text-primary' : 'border-border'}`}>{item === 'none' ? local('None', 'بدون', 'Aucun') : item === 'pill' ? local('Solid pill', 'خلفية ثابتة', 'Pastille opaque') : local('Shadow', 'ظل', 'Ombre')}</button>)}</div><p className="text-xs text-muted-foreground">{local('Contrast preview: verify the text remains readable on your image.', 'تحقق من وضوح النص فوق صورتك؛ التباين يعتمد على الصورة.', 'Vérifiez la lisibilité sur l’image : le contraste dépend de la photo.')}</p></div>
              {overlayFontSize < 32 && <p role="status" className="text-xs text-amber-600">{local('Small text may be difficult to read on a phone. Try 32 px or larger.', 'قد يصعب قراءة النص الصغير على الهاتف. جرّب ٣٢ بكسل أو أكثر.', 'Un petit texte peut être difficile à lire sur mobile. Essayez 32 px ou plus.')}</p>}
              {overlayText && (overlayPosition.x < 10 || overlayPosition.x > 90 || overlayPosition.y < 10 || overlayPosition.y > 90) && <p role="status" className="text-xs text-amber-600">{local('Text may be outside the recommended safe area.', 'قد يكون النص خارج المنطقة الآمنة الموصى بها.', 'Le texte peut dépasser la zone sûre recommandée.')}</p>}
              {(overlayContrast === null || overlayContrast < 4.5) && <p role="status" className="text-xs text-amber-600">{overlayContrast === null ? local('Image contrast cannot be checked reliably without a background. Add a pill or shadow.', 'لا يمكن فحص التباين بدقة دون خلفية. أضف خلفية أو ظلاً.', 'Le contraste ne peut pas être vérifié sans fond. Ajoutez une pastille ou une ombre.') : local(`Estimated contrast ${overlayContrast.toFixed(1)}:1 is below WCAG AA (4.5:1). Choose another text color.`, `التباين التقديري ${overlayContrast.toFixed(1)}:1 أقل من معيار WCAG AA ‏(4.5:1). اختر لوناً آخر.`, `Contraste estimé ${overlayContrast.toFixed(1)}:1 inférieur au seuil WCAG AA (4,5:1). Choisissez une autre couleur.`)}</p>}

                {/* Font selection */}
                <div className="grid min-w-0 gap-2 rounded-xl border border-border/70 bg-background/30 p-3">
                  <Label>{t('form.visuals.font')}</Label>
                  <div className="grid min-w-0 grid-cols-3 gap-2">
                    {FONTS.filter((font) => approvedFonts.includes(font.id)).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                      onClick={() => { saveHistory(); setOverlayFont(f.id) }}
                        aria-pressed={overlayFont === f.id}
                        className={`min-w-0 rounded-lg border px-1 py-2 text-center text-sm transition-all ${
                          overlayFont === f.id
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-card text-muted-foreground hover:bg-muted'
                        }`}
                        style={{ fontFamily: `"${f.id}", sans-serif` }}
                      >
                        <span className="block break-words text-lg leading-tight">{f.sample}</span>
                        <span className="text-[10px] opacity-70">{f.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font size */}
                <div className="grid min-w-0 gap-2 rounded-xl border border-border/70 bg-background/30 p-3">
                  <Label>{t('form.visuals.size')}</Label>
                  <div className="flex gap-1.5">
                    {FONT_SIZES.map((fs) => (
                      <button
                        key={fs}
                        type="button"
                        onClick={() => { saveHistory(); setOverlayFontSize(fs) }}
                        aria-pressed={overlayFontSize === fs}
                        className={`flex-1 rounded-lg border py-1.5 text-xs font-medium transition-all ${
                          overlayFontSize === fs
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-card text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        {fs} px
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text color */}
                <div className="grid min-w-0 gap-2 rounded-xl border border-border/70 bg-background/30 p-3">
                  <Label>{t('form.visuals.color')}</Label>
                  <div className="flex gap-2">
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => { saveHistory(); setOverlayColor(c.id) }}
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

                <div className="grid gap-2 rounded-xl border border-border p-3"><Label htmlFor="brand-color">Brand kit · saved in this browser</Label><div className="flex gap-2"><input id="brand-color" type="color" value={brandColor} onChange={(e) => { setBrandColor(e.target.value); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo, color: e.target.value, fonts: approvedFonts, logoPosition, logoLocked })) }} className="size-10 rounded border border-border bg-transparent" /><label className="flex flex-1 items-center text-xs text-muted-foreground">Logo file<input type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { const nextLogo = String(reader.result); setLogo(nextLogo); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo: nextLogo, color: brandColor, fonts: approvedFonts, logoPosition, logoLocked })) }; reader.readAsDataURL(file) }} /><span className="ms-2 rounded-md border border-border px-3 py-2 text-foreground">Choose</span></label></div><div className="grid grid-cols-2 gap-2"><select aria-label="Logo position" disabled={logoLocked} value={logoPosition} onChange={(e) => { setLogoPosition(e.target.value); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo, color: brandColor, fonts: approvedFonts, logoPosition: e.target.value, logoLocked })) }} className="h-9 rounded border border-border bg-background px-2 text-xs disabled:opacity-60"><option value="top-left">Top left</option><option value="top-right">Top right</option><option value="bottom-left">Bottom left</option><option value="bottom-right">Bottom right</option></select><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={logoLocked} onChange={(e) => { setLogoLocked(e.target.checked); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo, color: brandColor, fonts: approvedFonts, logoPosition, logoLocked: e.target.checked })) }} className="accent-primary" />Lock logo position</label></div><fieldset className="grid gap-1"><legend className="text-xs font-medium">Approved fonts</legend>{FONTS.map((font) => <label key={font.id} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={approvedFonts.includes(font.id)} disabled={approvedFonts.includes(font.id) && approvedFonts.length === 1} onChange={(e) => { const fonts = e.target.checked ? [...approvedFonts, font.id] : approvedFonts.filter((id) => id !== font.id); setApprovedFonts(fonts); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo, color: brandColor, fonts, logoPosition, logoLocked })) }} className="accent-primary" />{font.label}</label>)}</fieldset><p className="text-xs text-muted-foreground">Brand settings are browser-local, not synced across team devices.</p></div>

                <div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={undo} disabled={!history.length}>Undo</Button><Button type="button" variant="outline" size="sm" onClick={redo} disabled={!future.length}>Redo</Button></div>

                <label className="grid gap-1 text-xs text-muted-foreground">Alt text for saved image<input value={altText} onChange={(e) => setAltText(e.target.value)} maxLength={250} placeholder="Describe the product and scene" className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" /></label>

                {/* Reset overlay */}
                {overlayText && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => {
                      saveHistory()
                      setOverlayText('')
                      setOfferText('')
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
        <Card className="min-w-0 overflow-hidden border-border/80 bg-card/70 xl:sticky xl:top-5">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border/70 py-4">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Palette className="size-4 text-primary" />
                {t('form.visuals.previewTitle')}
              </CardTitle>
              <CardDescription className="mt-1">{t('form.visuals.previewDesc')}</CardDescription>
            </div>
            {imageUrl && !isGenerating && <div className="flex flex-wrap items-center gap-2"><Button onClick={saveToLibrary} size="sm">Save to library</Button><Button onClick={handoffToPostGenerator} variant="outline" size="sm">Send to Post Generator</Button><label className="text-xs text-muted-foreground"><span className="sr-only">Download format</span><select value={exportFormat} onChange={(e) => setExportFormat(e.target.value as 'png' | 'jpeg')} className="h-9 rounded-lg border border-border bg-background px-2 text-xs"><option value="png">PNG</option><option value="jpeg">JPG</option></select></label><Button onClick={handleDownload} size="sm" className="gap-2"><Download className="size-4" />Download {exportFormat === 'png' ? 'PNG' : 'JPG'}</Button></div>}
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
                <div className="mx-auto w-full max-w-[560px] overflow-hidden rounded-xl bg-black" style={{ aspectRatio: getExportSize(ratio).width / getExportSize(ratio).height }}>
                <canvas
                  ref={canvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  aria-label={t('form.visuals.previewCanvasLabel')}
                  className="block h-full w-full touch-none cursor-move object-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  tabIndex={0}
                  style={{ aspectRatio: getExportSize(ratio).width / getExportSize(ratio).height }}
                />
                </div>
                {variations.length > 1 && <div className="mt-3 grid grid-cols-4 gap-2">{variations.map((source, index) => <button key={index} type="button" onClick={() => setImageUrl(source)} aria-label={`Select variation ${index + 1}`} className="min-w-0 overflow-hidden rounded-lg border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><NextImage src={source} alt={`Variation ${index + 1}`} width={120} height={120} unoptimized className="aspect-square h-auto w-full object-cover" /></button>)}</div>}
                {savedVisuals.length > 0 && <section className="mt-4 grid gap-2" aria-label="Saved visual library"><h3 className="text-sm font-semibold">Saved in this browser</h3><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{savedVisuals.map((saved, index) => <button key={`${saved.savedAt}-${index}`} type="button" onClick={() => { setImageUrl(saved.image); setAltText(saved.alt) }} aria-label={`Open saved visual ${index + 1}: ${saved.alt || 'visual'}`} className="min-w-0 overflow-hidden rounded-lg border border-border text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><NextImage src={saved.image} alt={saved.alt} width={240} height={240} unoptimized className="aspect-square h-auto w-full object-cover" /><span className="block truncate px-2 py-1 text-[10px] text-muted-foreground">{saved.width} × {saved.height}</span></button>)}</div></section>}
              </div>
            )}
            {!imageUrl && !isGenerating && savedVisuals.length > 0 && <section className="w-full max-w-xl rounded-xl border border-border bg-card/70 p-4" aria-label={local('Saved visual library', 'معرض التصاميم المحفوظة', 'Bibliothèque visuelle')}><h3 className="mb-3 text-sm font-semibold">{local('Saved in this browser', 'محفوظة على هذا الجهاز', 'Enregistrées sur cet appareil')}</h3><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{savedVisuals.map((saved, index) => <button key={`${saved.savedAt}-${index}`} type="button" onClick={() => { setImageUrl(saved.image); setVariations([saved.image]); setAltText(saved.alt) }} aria-label={`${local('Open saved visual', 'افتح التصميم المحفوظ', 'Ouvrir le visuel')} ${index + 1}: ${saved.alt || 'visual'}`} className="min-w-0 overflow-hidden rounded-lg border border-border text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><NextImage src={saved.image} alt={saved.alt} width={240} height={240} unoptimized className="aspect-square h-auto w-full object-cover" /><span className="block truncate px-2 py-1 text-[10px] text-muted-foreground">{saved.width} x {saved.height}</span></button>)}</div></section>}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
