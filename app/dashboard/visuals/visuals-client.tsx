'use client'

import * as React from 'react'
import NextImage from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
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
  Loader2,
  Palette,
  Sparkles,
  RotateCcw,
  Trash2,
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
  const searchParams = useSearchParams()
  const local = (en: string, ar: string, fr: string) => lang === 'ar' ? ar : lang === 'fr' ? fr : en
  const [prompt, setPrompt] = React.useState('')
  const [style, setStyle] = React.useState('modern')
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [imageUrl, setImageUrl] = React.useState<string | null>(null)
  const [warning, setWarning] = React.useState<string | null>(null)
  const [mode, setMode] = React.useState<string | null>(null)
  const [ratio, setRatio] = React.useState<VisualRatio>('square')
  const [previewZoom, setPreviewZoom] = React.useState(100)
  const [activeStep, setActiveStep] = React.useState(1)
  const [imageSource, setImageSource] = React.useState<'scene' | 'photo'>('scene')
  const [uploadedPhoto, setUploadedPhoto] = React.useState<string | null>(null)
  const [variations, setVariations] = React.useState<string[]>([])
  const [remaining, setRemaining] = React.useState<number | null>(null)
  const [quotaLimit, setQuotaLimit] = React.useState<number | null>(null)
  const [quotaReady, setQuotaReady] = React.useState(false)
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
  const [campaignHandoff, setCampaignHandoff] = React.useState<{ id: string; name: string } | null>(null)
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
    if (searchParams.get('from') !== 'calendar') return
    try {
      const handoff = sessionStorage.getItem('mena-ai-calendar-visual')
      if (!handoff) return
      const parsed = JSON.parse(handoff) as { topic?: string; content?: string }
      window.setTimeout(() => setPrompt([parsed.topic, parsed.content].filter(Boolean).join('. ')), 0)
      sessionStorage.removeItem('mena-ai-calendar-visual')
    } catch { /* ignore invalid handoff data */ }
  }, [searchParams])

  React.useEffect(() => {
    const campaignId = searchParams.get('campaignId')
    if (!campaignId) return
    let cancelled = false
    const request = window.setTimeout(() => {
      void fetch(`/api/campaigns/${encodeURIComponent(campaignId)}`)
        .then(async (response) => {
          const data = await response.json()
          if (!response.ok) throw new Error(data.error || 'Could not load this campaign.')
          return data as { campaign: { id: string; name: string; goal: string; audience: string; market: string; tone: string }; product: { name: string; price: number | null; currency: string | null } | null; offer: { name: string; discount: string | null; start_date: string; end_date: string } | null }
        })
        .then(({ campaign, product, offer }) => {
          if (cancelled) return
          const productHint = product ? `Product focus: ${product.name}${product.price != null ? `, listed at ${product.price} ${product.currency || ''}` : ''}.` : ''
          const offerHint = offer ? `Campaign offer: ${offer.name}${offer.discount ? `, ${offer.discount}` : ''}; owner-approved dates ${offer.start_date} to ${offer.end_date}. Keep all text, labels, and logos out of the generated image.` : ''
          setPrompt(`Create a polished social media campaign scene for ${campaign.name}. Goal: ${campaign.goal}. Audience: ${campaign.audience}. Market: ${campaign.market}. Brand direction: ${campaign.tone}. ${productHint} ${offerHint} Leave clear space for text to be added in the editor.`.slice(0, 1600))
          setAltText(`Campaign visual for ${campaign.name}`)
          setCampaignHandoff({ id: campaign.id, name: campaign.name })
        })
        .catch((cause) => { if (!cancelled) setWarning(cause instanceof Error ? cause.message : 'Could not load this campaign.') })
    }, 0)
    return () => { cancelled = true; window.clearTimeout(request) }
  }, [searchParams])

  React.useEffect(() => {
    let cancelled = false
    fetch('/api/generate-image').then(async (res) => {
      const data = await res.json().catch(() => ({}))
      if (cancelled) return
      if (!res.ok) {
        setWarning(resolveApiError(data, t))
        return
      }
      if (typeof data.remaining === 'number') { setRemaining(data.remaining); setQuotaLimit(data.limit); setQuotaReady(true) }
    }).catch(() => {
      if (!cancelled) setWarning(lang === 'ar'
        ? 'تعذر التحقق من حصة الصور. حدّث الصفحة وحاول مجددًا.'
        : lang === 'fr'
          ? 'Impossible de vérifier le quota d’images. Actualisez la page et réessayez.'
          : 'Could not check image quota. Refresh and try again.')
    })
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
    return () => { cancelled = true; window.clearTimeout(storageTimer) }
  }, [brandKitStorageKey, libraryStorageKey, lang, t])

  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const imageRef = React.useRef<HTMLImageElement | null>(null)
  const logoRef = React.useRef<HTMLImageElement | null>(null)
  const logoInputRef = React.useRef<HTMLInputElement>(null)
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
    if (imageSource === 'scene' && (!quotaReady || !prompt.trim() || remaining === 0)) return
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
        if (typeof data.remaining === 'number') setRemaining(data.remaining)
        if (typeof data.limit === 'number') setQuotaLimit(data.limit)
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

  const deleteSavedVisual = (index: number) => {
    const items = [...savedVisuals]
    items.splice(index, 1)
    try {
      localStorage.setItem(libraryStorageKey, JSON.stringify(items))
      setSavedVisuals(items)
    } catch { setWarning('Could not update this browser’s visual library.') }
  }

  const handoffToPostGenerator = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawCanvas(false)
    const image = canvas.toDataURL('image/jpeg', 0.88)
    drawCanvas()
    sessionStorage.setItem('mena-ai-visual-handoff', JSON.stringify({ topic: offerText || prompt, altText, image, ratio }))
    const campaignParam = campaignHandoff ? `&campaignId=${encodeURIComponent(campaignHandoff.id)}` : ''
    window.location.assign(`/dashboard/post-generator?from=visual-studio${campaignParam}`)
  }

  const removeBrandLogo = () => {
    logoRef.current = null
    setLogo(null)
    if (logoInputRef.current) logoInputRef.current.value = ''
    localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo: null, color: brandColor, fonts: approvedFonts, logoPosition, logoLocked }))
    if (imageRef.current) drawCanvas()
  }

  const chooseTemplate = (selected: typeof TEMPLATES[number]) => { setTemplate(selected.id); saveHistory(); setOverlayPosition(selected.positions[ratio]) }

  const renderTemplateCards = () => TEMPLATES.map((item) => (
    <button
      key={item.id}
      type="button"
      title={item.title}
      aria-label={item.title}
      aria-pressed={template === item.id}
      onClick={() => chooseTemplate(item)}
      className={`group relative min-w-0 rounded-xl border p-2 text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${template === item.id ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background/50 hover:bg-muted'}`}
    >
      <span className="relative mb-2 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-gradient-to-br from-primary/20 via-card to-muted">
        <span className="absolute inset-x-[18%] top-[18%] h-1/4 rounded bg-background/70" />
        <span className={`absolute inset-x-[28%] h-1 rounded-full bg-primary/80 ${item.id === 'promo' ? 'top-[25%]' : item.id === 'new-product' ? 'bottom-[26%]' : item.id === 'testimonial' ? 'bottom-[22%]' : 'top-1/2'}`} />
        <span className="absolute inset-x-[35%] bottom-[12%] h-1 rounded-full bg-foreground/25" />
        {template === item.id && <Check className="absolute end-1.5 top-1.5 size-4 rounded-full bg-primary p-0.5 text-primary-foreground" />}
      </span>
      <span className="block truncate whitespace-nowrap text-xs font-medium">{item.title}</span>
    </button>
  ))

  const stepSummary = (number: number, title: string, hint: string) => (
    <button type="button" aria-expanded={activeStep === number} aria-controls={`visual-step-${number}`} onClick={() => setActiveStep(activeStep === number ? 0 : number)} className="flex min-h-11 w-full min-w-0 items-center gap-3 rounded-xl text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${activeStep === number ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-muted-foreground'}`}>{number}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-foreground">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{hint}</span>
      </span>
      <span className="text-xs text-muted-foreground" aria-hidden="true">{activeStep === number ? '−' : '+'}</span>
    </button>
  )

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

      {campaignHandoff && <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm"><div><p className="font-medium">{local(`Creating a visual for ${campaignHandoff.name}`, `إنشاء صورة لحملة ${campaignHandoff.name}`, `Création d’un visuel pour ${campaignHandoff.name}`)}</p><p className="mt-1 text-xs text-muted-foreground">{local('To link the image to this campaign, send it to the Post Generator and save the generated post. Saving to this browser library alone does not sync it.', 'لربط الصورة بهذه الحملة، أرسلها إلى منشئ المنشورات واحفظ المنشور. حفظها في مكتبة المتصفح وحده لا يزامنها.', 'Pour lier le visuel à cette campagne, envoyez-le au générateur de posts puis enregistrez le post. La bibliothèque du navigateur seule ne le synchronise pas.')}</p></div><Link href="/dashboard/campaigns" className="min-h-10 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted">{local('Back to campaigns', 'العودة إلى الحملات', 'Retour aux campagnes')}</Link></section>}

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

      <div className="grid min-w-0 grid-cols-1 items-start gap-4 pb-24 md:grid-cols-2 md:pb-0 xl:grid-cols-[340px_minmax(0,1fr)_280px]">
        {/* Workflow controls: one step open at a time. */}
        <div className="order-2 grid min-w-0 content-start gap-4 md:col-span-2 md:grid-cols-2 xl:order-1 xl:col-span-1 xl:grid-cols-1" aria-label="Visual creation steps">
          <section className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            {stepSummary(1, local('Scene', 'Scene', 'Scene'), local('Describe the scene, format, and product source.', 'Describe the scene, format, and product source.', 'Describe the scene, format, and product source.'))}
            {activeStep === 1 && <div id="visual-step-1" className="mt-4 grid min-w-0 gap-3">
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="prompt">{t('form.visuals.promptLabel')}</Label>
                <Textarea id="prompt" rows={3} maxLength={1600} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t('form.visuals.promptPlaceholder')} className="min-w-0 resize-y" />
                <div className="flex min-w-0 items-start justify-between gap-2 text-xs text-muted-foreground">
                  <span className="min-w-0">{prompt.trim().length > 0 && prompt.trim().length < 18 ? 'Try adding the product, setting, lighting, and mood for a clearer result.' : t('form.visuals.promptHelper')}</span>
                  <span className="shrink-0 tabular-nums">{prompt.length}/1600</span>
                </div>
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="visual-ratio">{local('Aspect ratio', 'Aspect ratio', 'Aspect ratio')}</Label>
                <select id="visual-ratio" value={ratio} onChange={(e) => setRatio(e.target.value as VisualRatio)} className="h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {RATIOS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
                <p className="text-xs leading-5 text-muted-foreground">{getExportSize(ratio).width} × {getExportSize(ratio).height} px · {getExportSize(ratio).platform}</p>
              </div>
              <fieldset className="grid min-w-0 gap-2">
                <legend className="text-sm font-medium">{local('Product image source', 'Product image source', 'Product image source')}</legend>
                <div className="grid grid-cols-2 gap-2">
                  {([{ value: 'photo', label: local('Use my product photo', 'Use my product photo', 'Use my product photo') }, { value: 'scene', label: local('Generate a scene', 'Generate a scene', 'Generate a scene') }] as const).map((source) => <button key={source.value} type="button" aria-pressed={imageSource === source.value} onClick={() => setImageSource(source.value)} className={`min-h-10 min-w-0 rounded-lg border px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${imageSource === source.value ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background hover:bg-muted'}`}><span className="block truncate">{source.label}</span>{imageSource === source.value && <Check className="mx-auto mt-1 size-3.5" />}</button>)}
                </div>
                {imageSource === 'photo' ? <div className="grid min-w-0 gap-2">
                  <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">Upload a product photo<input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setUploadedPhoto(String(reader.result)); reader.readAsDataURL(file) }} className="min-w-0 text-xs text-foreground file:me-2 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-2" /></label>
                  <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">Catalog product (names only)<select value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)} className="h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm text-foreground"><option value="">Choose for alt text</option>{catalogProducts.map((product) => <option key={product.id} value={product.name}>{product.name}</option>)}</select></label>
                </div> : <p className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs leading-5">No text, logos, brand names, or labels will be requested in the generated scene.</p>}
                <p className="text-xs leading-5 text-muted-foreground">{local('Use your real product photo for accurate packaging.', 'Use your real product photo for accurate packaging.', 'Use your real product photo for accurate packaging.')}</p>
              </fieldset>
              <details className="rounded-xl border border-border/70 bg-background/30 p-3">
                <summary className="min-h-10 cursor-pointer text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{t('form.visuals.promptIdeas')}</summary>
                <div className="mt-2 flex flex-wrap gap-2">{PROMPT_STARTERS.map((starter) => <button key={starter.labelKey} type="button" onClick={() => setPrompt(starter.prompt)} className="min-h-10 rounded-full border border-border bg-card px-3 text-xs hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{t(starter.labelKey)}</button>)}</div>
              </details>
            </div>}
          </section>

          <section className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            {stepSummary(2, local('Template and style', 'Template and style', 'Template and style'), local('Choose a campaign layout and visual direction.', 'Choose a campaign layout and visual direction.', 'Choose a campaign layout and visual direction.'))}
            {activeStep === 2 && <div id="visual-step-2" className="mt-4 grid min-w-0 gap-3">
              <div className="grid grid-cols-2 gap-2">{renderTemplateCards()}</div>
              <fieldset className="grid min-w-0 gap-2">
                <legend className="text-sm font-medium">{t('form.visuals.style')}</legend>
                <div className="grid grid-cols-2 gap-2">{STYLES.map((item) => <button key={item.id} type="button" aria-pressed={style === item.id} onClick={() => setStyle(item.id)} className={`flex min-h-10 min-w-0 items-center justify-between gap-2 rounded-lg border px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${style === item.id ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background hover:bg-muted'}`}><span className="min-w-0 truncate">{item.emoji} {t(item.labelKey)}</span>{style === item.id && <Check className="size-4 shrink-0" />}</button>)}</div>
              </fieldset>
              <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={makeFour} onChange={(e) => setMakeFour(e.target.checked)} className="size-4 shrink-0 accent-primary" />{local('Generate 4 variations', 'Generate 4 variations', 'Generate 4 variations')} <span className="text-xs text-muted-foreground">(x4)</span></label>
              <p className="text-xs leading-5 text-muted-foreground">Negative instruction: no text, no logos, no brand names, no labels.</p>
              <Button onClick={handleGenerate} disabled={isGenerating || (imageSource === 'scene' && (!quotaReady || !prompt.trim())) || (imageSource === 'photo' && !uploadedPhoto) || (imageSource === 'scene' && remaining !== null && remaining < (makeFour ? 4 : 1))} className="hidden min-h-11 w-full gap-2 md:flex">
                {isGenerating ? <><Loader2 className="size-4 animate-spin" />{t('form.visuals.generating')}</> : <><Sparkles className="size-4" />{t('form.visuals.generate')}<span className="ms-auto text-xs">{remaining ?? '?'}{quotaLimit ? ` / ${quotaLimit}` : ''} left</span></>}
              </Button>
              {remaining === 0 && <p role="status" className="text-xs text-amber-600">Monthly image quota used. Generation will be available after your plan resets.</p>}
              {imageSource === 'scene' && !quotaReady && !warning && <p role="status" className="text-xs text-muted-foreground">Checking image quota before enabling generation…</p>}
              {remaining !== null && remaining > 0 && remaining < (makeFour ? 4 : 1) && <p role="status" className="text-xs text-amber-600">Not enough generations remaining for four variations.</p>}
              <button type="button" disabled className="min-h-10 rounded-lg border border-border px-3 text-xs text-muted-foreground opacity-70" aria-label="Background removal coming soon">Remove background — coming soon</button>
            </div>}
          </section>

          <section className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            {stepSummary(3, local('Text overlay', 'Text overlay', 'Text overlay'), local('Set your offer copy and typography.', 'Set your offer copy and typography.', 'Set your offer copy and typography.'))}
            {activeStep === 3 && <div id="visual-step-3" className="mt-4 grid min-w-0 gap-3">
              <div className="grid min-w-0 gap-2 rounded-xl border border-border/70 bg-background/30 p-3">
                <Label htmlFor="offer-select">{local('Approved offer', 'Approved offer', 'Approved offer')}</Label>
                <select id="offer-select" disabled className="h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm opacity-70"><option>{local('No approved offers configured yet', 'No approved offers configured yet', 'No approved offers configured yet')}</option></select>
                <p className="break-words text-xs leading-5 text-amber-600">{local('Manual text is not linked to an approved offer.', 'Manual text is not linked to an approved offer.', 'Manual text is not linked to an approved offer.')}</p>
                <Label htmlFor="overlay-text">{t('form.visuals.overlay')}</Label>
                <Input id="overlay-text" value={overlayText} onChange={(e) => { saveHistory(); setOfferText(e.target.value); setOverlayText(e.target.value) }} placeholder={t('form.visuals.overlayPlaceholder')} maxLength={120} dir="auto" className="min-w-0" style={{ fontFamily: `"${overlayFont}", "Cairo", sans-serif` }} />
                <p className="text-xs text-muted-foreground">{t('form.visuals.exactTextHelper')}</p>
                {overlayText && <label className="grid gap-1 text-xs text-muted-foreground">Manual offer expires on (optional)<input type="date" value={offerEndDate} onChange={(e) => setOfferEndDate(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" /></label>}
                {offerEndDate && getOfferExpiryStatus(`${offerEndDate}T23:59:59`) !== 'active' && <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-600">{getOfferExpiryStatus(`${offerEndDate}T23:59:59`) === 'expired' ? 'This offer has expired.' : 'This offer expires within 48 hours.'}</p>}
              </div>
              <div className="grid grid-cols-3 gap-2">{([{ label: local('Top', 'Top', 'Top'), y: 15 }, { label: local('Center', 'Center', 'Center'), y: 50 }, { label: local('Bottom', 'Bottom', 'Bottom'), y: 82 }] as const).map((item) => <button key={item.y} type="button" aria-pressed={overlayPosition.y === item.y} onClick={() => { saveHistory(); setOverlayPosition({ x: 50, y: item.y }) }} className={`min-h-10 rounded-lg border px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${overlayPosition.y === item.y ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background hover:bg-muted'}`}>{item.label}{overlayPosition.y === item.y && <Check className="mx-auto mt-0.5 size-3.5" />}</button>)}</div>
              <p className="text-xs leading-5 text-muted-foreground">Drag the outlined text on the preview. Keep it inside the safe area.</p>
              <div className="grid grid-cols-3 gap-2">{(['none', 'pill', 'shadow'] as const).map((item) => <button key={item} type="button" aria-pressed={backgroundStyle === item} onClick={() => { saveHistory(); setBackgroundStyle(item) }} className={`min-h-10 rounded-lg border px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${backgroundStyle === item ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background hover:bg-muted'}`}>{item === 'none' ? 'None' : item === 'pill' ? 'Pill' : 'Shadow'}{backgroundStyle === item && <Check className="mx-auto mt-0.5 size-3.5" />}</button>)}</div>
              {(overlayContrast === null || overlayContrast < 4.5) && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-600">{overlayContrast === null ? 'Contrast depends on your image. Add a pill or shadow.' : `Estimated contrast ${overlayContrast.toFixed(1)}:1 is below WCAG AA.`}</p>}
              <div className="grid min-w-0 grid-cols-3 gap-2">{FONTS.filter((font) => approvedFonts.includes(font.id)).map((font) => <button key={font.id} type="button" aria-pressed={overlayFont === font.id} onClick={() => { saveHistory(); setOverlayFont(font.id) }} className={`min-h-14 min-w-0 rounded-lg border px-1 py-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${overlayFont === font.id ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background hover:bg-muted'}`} style={{ fontFamily: `"${font.id}", sans-serif` }}><span className="block truncate text-base">{font.sample}</span><span className="block truncate text-[10px] text-muted-foreground">{font.label}</span></button>)}</div>
              <div className="grid gap-2 rounded-xl border border-border/70 bg-background/30 p-3"><div className="flex items-center justify-between gap-2"><Label htmlFor="overlay-size">{t('form.visuals.size')}</Label><span className="text-sm font-semibold tabular-nums text-primary">{overlayFontSize} px</span></div><input id="overlay-size" type="range" min={0} max={FONT_SIZES.length - 1} step={1} value={Math.max(0, FONT_SIZES.indexOf(overlayFontSize))} onChange={(e) => { saveHistory(); setOverlayFontSize(FONT_SIZES[Number(e.target.value)]) }} className="h-10 w-full accent-primary" /></div>
              <div className="flex flex-wrap items-center gap-3">{TEXT_COLORS.map((color) => <button key={color.id} type="button" title={color.label} aria-label={color.label} aria-pressed={overlayColor === color.id} onClick={() => { saveHistory(); setOverlayColor(color.id) }} className={`size-7 rounded-full border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${overlayColor === color.id ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : ''}`} style={{ backgroundColor: color.id }} />)}</div>
              {overlayFontSize < 32 && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-600">Small text may be difficult to read on a phone.</p>}
              {overlayText && (overlayPosition.x < 10 || overlayPosition.x > 90 || overlayPosition.y < 10 || overlayPosition.y > 90) && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-600">Text may be outside the recommended safe area.</p>}
              {overlayText && <Button variant="outline" size="sm" className="min-h-10 gap-2" onClick={() => { saveHistory(); setOverlayText(''); setOfferText(''); setOverlayPosition({ x: 50, y: 18 }) }}><RotateCcw className="size-3" />{t('form.visuals.resetOverlay')}</Button>}
            </div>}
          </section>

          <section className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            {stepSummary(4, local('Brand kit and alt text', 'Brand kit and alt text', 'Brand kit and alt text'), local('Add your logo and accessibility description.', 'Add your logo and accessibility description.', 'Add your logo and accessibility description.'))}
            {activeStep === 4 && <div id="visual-step-4" className="mt-4 grid min-w-0 gap-3">
              <details className="rounded-xl border border-border/70 bg-background/30 p-3">
                <summary className="flex min-h-10 cursor-pointer items-center justify-between gap-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span>Brand kit</span><span className="text-xs text-muted-foreground">Browser saved</span></summary>
                <div className="mt-3 grid min-w-0 gap-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-3"><input id="brand-color" type="color" value={brandColor} aria-label="Primary brand color" onChange={(e) => { setBrandColor(e.target.value); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo, color: e.target.value, fonts: approvedFonts, logoPosition, logoLocked })) }} className="size-10 shrink-0 rounded border border-border bg-transparent" /><label className="min-w-0 flex-1 text-xs text-muted-foreground">Logo<input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="mt-1 block w-full min-w-0 text-xs text-foreground file:me-2 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-2" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { const nextLogo = String(reader.result); setLogo(nextLogo); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo: nextLogo, color: brandColor, fonts: approvedFonts, logoPosition, logoLocked })) }; reader.readAsDataURL(file) }} /></label>{logo && <><NextImage src={logo} alt="Brand logo preview" width={48} height={48} unoptimized className="size-12 rounded-lg border border-border bg-background object-contain p-1" /><Button type="button" variant="outline" size="sm" onClick={removeBrandLogo} className="min-h-10 gap-2 text-destructive"><Trash2 className="size-4" />Remove logo</Button></>}</div>
                  <div className="grid min-w-0 grid-cols-2 gap-2"><select aria-label="Logo position" disabled={logoLocked} value={logoPosition} onChange={(e) => { setLogoPosition(e.target.value); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo, color: brandColor, fonts: approvedFonts, logoPosition: e.target.value, logoLocked })) }} className="h-10 min-w-0 rounded-lg border border-border bg-background px-2 text-xs disabled:opacity-60"><option value="top-left">Top left</option><option value="top-right">Top right</option><option value="bottom-left">Bottom left</option><option value="bottom-right">Bottom right</option></select><label className="flex min-h-10 min-w-0 items-center gap-2 text-xs"><input type="checkbox" checked={logoLocked} onChange={(e) => { setLogoLocked(e.target.checked); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo, color: brandColor, fonts: approvedFonts, logoPosition, logoLocked: e.target.checked })) }} className="size-4 shrink-0 accent-primary" />Lock position</label></div>
                  <fieldset className="grid gap-2"><legend className="text-xs font-medium">Approved fonts</legend>{FONTS.map((font) => <label key={font.id} className="flex min-h-8 items-center gap-2 text-xs"><input type="checkbox" checked={approvedFonts.includes(font.id)} disabled={approvedFonts.includes(font.id) && approvedFonts.length === 1} onChange={(e) => { const fonts = e.target.checked ? [...approvedFonts, font.id] : approvedFonts.filter((id) => id !== font.id); setApprovedFonts(fonts); localStorage.setItem(brandKitStorageKey, JSON.stringify({ logo, color: brandColor, fonts, logoPosition, logoLocked })) }} className="size-4 accent-primary" />{font.label}</label>)}</fieldset>
                </div>
              </details>
              <label className="grid gap-2 text-xs font-medium text-muted-foreground">Alt text<input value={altText} onChange={(e) => setAltText(e.target.value)} maxLength={250} placeholder="Describe the product and scene" className="h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm text-foreground" /></label>
            </div>}
          </section>
        </div>

        {/* Sticky center preview and export actions. */}
        <Card className="order-1 min-w-0 overflow-hidden border-border/80 bg-card/70 md:col-span-2 xl:sticky xl:top-4 xl:order-2 xl:col-span-1 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto">
          <CardHeader className="border-b border-border/70 py-4">
            <CardTitle className="flex items-center gap-2 text-base"><Palette className="size-4 text-primary" />{t('form.visuals.previewTitle')}</CardTitle>
            <CardDescription>{t('form.visuals.previewDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="grid min-w-0 gap-3 p-4">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/50 p-2">
              <Badge variant="secondary">{ratio === 'square' ? '1:1' : ratio === 'portrait' ? '4:5' : '9:16'} · {getExportSize(ratio).width} × {getExportSize(ratio).height}</Badge>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground"><span>Zoom</span><select value={previewZoom} onChange={(e) => setPreviewZoom(Number(e.target.value))} className="h-9 rounded-lg border border-border bg-background px-2 text-foreground"><option value={50}>50%</option><option value={75}>75%</option><option value={100}>100%</option></select></label>
                <Button type="button" variant="outline" size="sm" aria-label="Undo" onClick={undo} disabled={!history.length} className="min-h-9 px-2"><RotateCcw className="size-4" /></Button>
                <Button type="button" variant="outline" size="sm" aria-label="Redo" onClick={redo} disabled={!future.length} className="min-h-9 px-2"><RotateCcw className="size-4 -scale-x-100" /></Button>
              </div>
            </div>
            <div className="flex min-h-[360px] items-center justify-center overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-background to-background p-3 sm:min-h-[480px]">
              {!imageUrl && !isGenerating && <div className="grid max-w-md justify-items-center gap-4 rounded-2xl border border-dashed border-border/80 bg-card/50 px-5 py-8 text-center"><Sparkles className="size-8 text-primary" /><div><h3 className="font-heading text-base font-semibold">{t('form.visuals.emptyTitle')}</h3><p className="mt-1 text-sm text-muted-foreground">{t('form.visuals.emptyDesc')}</p></div></div>}
              {isGenerating && <div className="grid justify-items-center gap-4 p-8"><Loader2 className="size-10 animate-spin text-primary" /><div className="text-center"><p className="font-medium">{t('form.visuals.generating')}</p><p className="text-sm text-muted-foreground">{t('form.visuals.generatingDesc')}</p></div></div>}
              {imageUrl && !isGenerating && <div className="flex max-h-[65vh] w-full items-center justify-center overflow-auto"><div className="shrink-0 overflow-hidden rounded-xl bg-black" style={{ aspectRatio: `${getExportSize(ratio).width} / ${getExportSize(ratio).height}`, width: `${previewZoom}%`, maxWidth: '100%' }}><canvas ref={canvasRef} onPointerDown={handleCanvasPointerDown} onPointerMove={handleCanvasPointerMove} onPointerUp={handleCanvasPointerUp} onPointerCancel={handleCanvasPointerUp} aria-label={t('form.visuals.previewCanvasLabel')} className="block h-full w-full touch-none cursor-move object-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" tabIndex={0} style={{ aspectRatio: `${getExportSize(ratio).width} / ${getExportSize(ratio).height}` }} /></div></div>}
            </div>
            {imageUrl && variations.length > 1 && <div className="grid grid-cols-4 gap-2">{variations.map((source, index) => <button key={index} type="button" onClick={() => setImageUrl(source)} aria-label={`Select variation ${index + 1}`} className="min-w-0 overflow-hidden rounded-lg border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><NextImage src={source} alt={`Variation ${index + 1}`} width={120} height={120} unoptimized className="aspect-square h-auto w-full object-cover" /></button>)}</div>}
            {savedVisuals.length > 0 && <section className="grid gap-2"><h3 className="text-xs font-semibold text-muted-foreground">Saved in this browser</h3><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{savedVisuals.map((saved, index) => <div key={`${saved.savedAt}-${index}`} className="group relative min-w-0 overflow-hidden rounded-lg border border-border"><button type="button" onClick={() => { setImageUrl(saved.image); setVariations([saved.image]); setAltText(saved.alt) }} aria-label={`Open saved visual ${index + 1}: ${saved.alt || 'visual'}`} className="block w-full text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"><NextImage src={saved.image} alt={saved.alt} width={240} height={240} unoptimized className="aspect-square h-auto w-full object-cover" /></button><button type="button" onClick={() => deleteSavedVisual(index)} aria-label={`${t('form.visuals.deleteSavedVisual')} ${index + 1}`} title={t('form.visuals.deleteSavedVisual')} className="absolute right-1 top-1 inline-flex size-8 items-center justify-center rounded-md border border-white/20 bg-black/75 text-white opacity-100 shadow-sm transition hover:bg-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:opacity-0 sm:group-hover:opacity-100"><Trash2 className="size-4" /></button></div>)}</div></section>}
            {imageUrl && !isGenerating && <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
              <Button onClick={saveToLibrary} size="sm" className="min-h-10">Save to library</Button>
              <Button onClick={handoffToPostGenerator} variant="outline" size="sm" className="min-h-10">Send to Post Generator</Button>
              <label className="text-xs text-muted-foreground"><span className="sr-only">Download format</span><select value={exportFormat} onChange={(e) => setExportFormat(e.target.value as 'png' | 'jpeg')} className="h-10 rounded-lg border border-border bg-background px-2"><option value="png">PNG</option><option value="jpeg">JPG</option></select></label>
              <Button onClick={handleDownload} size="sm" className="min-h-10 gap-2"><Download className="size-4" />Download {exportFormat === 'png' ? 'PNG' : 'JPG'}</Button>
            </div>}
          </CardContent>
        </Card>

        {/* Optional quick tools stay available without widening tablet/mobile layouts. */}
        <aside className="hidden min-w-0 xl:order-3 xl:col-span-1 xl:block" aria-label="Quick tools">
          <details className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"><span>Quick ideas and templates</span><span className="text-xs text-muted-foreground">+</span></summary>
            <div className="mt-4 grid gap-5">
              <section className="grid gap-2"><h3 className="text-xs font-semibold text-muted-foreground">{t('form.visuals.promptIdeas')}</h3>{PROMPT_STARTERS.map((starter) => <button key={starter.labelKey} type="button" onClick={() => setPrompt(starter.prompt)} className="min-h-10 rounded-lg border border-border px-3 text-start text-xs hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{t(starter.labelKey)}</button>)}</section>
              <section className="grid gap-2"><h3 className="text-xs font-semibold text-muted-foreground">Templates</h3><div className="grid grid-cols-2 gap-2">{renderTemplateCards()}</div></section>
            </div>
          </details>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-border/80 bg-background/95 p-3 shadow-lg backdrop-blur md:hidden">
        <Button onClick={handleGenerate} disabled={isGenerating || (imageSource === 'scene' && (!quotaReady || !prompt.trim())) || (imageSource === 'photo' && !uploadedPhoto) || (imageSource === 'scene' && remaining !== null && remaining < (makeFour ? 4 : 1))} className="min-h-11 flex-1 gap-2"><Sparkles className="size-4" />{isGenerating ? t('form.visuals.generating') : t('form.visuals.generate')}<span className="ms-auto text-xs">{remaining ?? '?'}</span></Button>
        {imageUrl && <Button onClick={handleDownload} variant="outline" className="min-h-11 shrink-0 gap-2"><Download className="size-4" />{exportFormat.toUpperCase()}</Button>}
      </div>
    </>
  )
}
