'use client'

import * as React from 'react'
import { Check, Clipboard, Clock3, Copy, Loader2, MessageCircle, Package, Plus, Send, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react'
import { useApp } from '@/components/providers'
import { FormFeedback } from '@/components/dashboard/form-feedback'
import { REPLY_TONES } from '@/lib/form-options'
import { AI_CONTEXT_FIELD_LIMITS } from '@/lib/ai/context-limits.mjs'
import type { TranslationKey } from '@/lib/i18n'
import { resolveApiError } from '@/lib/resolve-api-message'
import { detectCustomerLanguage, findUncitedClaims, formatWorkspaceCurrency, hasUnresolvedClaims, isPersuasiveClaimAllowed, isReplyApprovedForCopy } from '@/lib/reply-bot/rules.mjs'
import { cn } from '@/lib/utils'

type ProductItem = { id: string; name: string; price: number | null; currency: string | null; stock_count?: number | null; inStock?: boolean; category?: string | null }
type Source = { type: 'product' | 'offer' | 'business_context'; id?: string; name: string; price?: number | null; currency?: string | null; stock_count?: number | null; discount?: string | null; end_date?: string; is_approved?: boolean; content?: string }
type ReplyRecord = {
  id?: string
  text: string
  language: string
  tone: string
  status: 'generated' | 'approved' | 'sent' | 'needs_review'
  sources: Source[]
  warnings: Record<string, boolean>
  claimsConfirmed: boolean
  editing: boolean
  channel: string
  updatedAt?: string
  privacyMode?: boolean
  originalText?: string
  originalState?: { status: ReplyRecord['status']; claimsConfirmed: boolean; warnings: Record<string, boolean> }
}
type RecentConversation = {
  id: string; customer_name?: string; customer_message?: string; ai_reply?: string; channel?: string
  reply_status?: ReplyRecord['status']; reply_tone?: string; reply_language?: string; reply_sources?: Source[]
  reply_warnings?: Record<string, boolean>; claims_confirmed?: boolean
  privacy_mode?: boolean; created_at?: string; sent_at?: string
}
type OfferItem = { id: string; name: string; discount: string | null; start_date: string; end_date: string; is_approved: boolean }
const CURRENCIES = ['TND', 'SAR', 'BHD', 'QAR', 'USD', 'EUR']
const CHANNELS = [{ value: 'whatsapp', label: 'WhatsApp' }, { value: 'instagram', label: 'Instagram' }, { value: 'facebook', label: 'Facebook' }, { value: 'email', label: 'Email' }]
const normalizeReplyChannel = (value: string | null | undefined) => {
  const normalized = value?.trim().toLowerCase()
  return CHANNELS.some((channel) => channel.value === normalized) ? normalized! : 'whatsapp'
}
const LANGUAGE_NAMES: Record<string, string> = { ar: 'Arabic', 'darija-ar': 'Tunisian Darija · Arabic script', 'darija-latn': 'Tunisian Darija · Latin script', fr: 'French', en: 'English' }
const LANGUAGE_LABELS: Record<string, [string, string, string]> = {
  ar: ['Arabic', 'العربية', 'Arabe'], 'darija-ar': ['Tunisian Darija · Arabic script', 'الدارجة التونسية · كتابة عربية', 'Derja tunisienne · arabe'],
  'darija-latn': ['Tunisian Darija · Latin script', 'الدارجة التونسية · كتابة لاتينية', 'Derja tunisienne · latin'], fr: ['French', 'الفرنسية', 'Français'], en: ['English', 'الإنجليزية', 'Anglais'],
}

export function ReplyBotForm({ initialProductId, currency = 'TND', locale = 'en-TN', accountKey = 'workspace', retentionDays = 30 }: { initialProductId?: string; currency?: string; locale?: string; accountKey?: string; retentionDays?: number }) {
  const { t, lang } = useApp()
  const tx = React.useCallback((en: string, ar: string, fr: string) => lang === 'ar' ? ar : lang === 'fr' ? fr : en, [lang])
  const [customerMessage, setCustomerMessage] = React.useState('')
  const [customerName, setCustomerName] = React.useState('')
  const [businessContext, setBusinessContext] = React.useState('')
  const [tone, setTone] = React.useState<string>(REPLY_TONES[0].value)
  const [languageOverride, setLanguageOverride] = React.useState<string | null>(null)
  const [showDetectedChip, setShowDetectedChip] = React.useState(true)
  const [selectedChannel, setSelectedChannel] = React.useState('whatsapp')
  const [privacyMode, setPrivacyMode] = React.useState(false)
  const [records, setRecords] = React.useState<ReplyRecord[]>([])
  const [recent, setRecent] = React.useState<RecentConversation[]>([])
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [error, setError] = React.useState('')
  const [actionError, setActionError] = React.useState('')
  const [copiedId, setCopiedId] = React.useState('')
  const [actionBusyId, setActionBusyId] = React.useState('')
  const [products, setProducts] = React.useState<ProductItem[]>([])
  const [selectedProductId, setSelectedProductId] = React.useState(initialProductId || 'all')
  const [productsLoadError, setProductsLoadError] = React.useState(false)
  const [isAddProductOpen, setIsAddProductOpen] = React.useState(false)
  const [newProductName, setNewProductName] = React.useState('')
  const [newProductPrice, setNewProductPrice] = React.useState('')
  const [newProductCurrency, setNewProductCurrency] = React.useState(CURRENCIES.includes(currency) ? currency : 'TND')
  const [productError, setProductError] = React.useState('')
  const [isAddingProduct, setIsAddingProduct] = React.useState(false)
  const [nowTimestamp, setNowTimestamp] = React.useState(0)
  const [offers, setOffers] = React.useState<OfferItem[]>([])
  const [selectedOfferId, setSelectedOfferId] = React.useState('relevant')
  const [offerName, setOfferName] = React.useState('')
  const [offerDiscount, setOfferDiscount] = React.useState('')
  const [offerStart, setOfferStart] = React.useState('')
  const [offerEnd, setOfferEnd] = React.useState('')

  const detectedLanguage = detectCustomerLanguage(customerMessage)
  const replyLanguage = languageOverride || detectedLanguage
  const replyLanguageCode = replyLanguage.startsWith('darija') ? 'ar' : replyLanguage
  const isDarija = replyLanguage.startsWith('darija')
  const isPersuasive = tone.toLowerCase() === 'persuasive'
  const canGenerate = customerMessage.trim().length > 0 && customerMessage.length < 2000 && !isGenerating
  const usageCounterClass = customerMessage.length >= 1800 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
  const visibleReplies = records

  React.useEffect(() => {
    let timer = 0
    try {
      const saved = JSON.parse(localStorage.getItem(`mena-ai-reply-settings:${accountKey}`) || '{}')
      timer = window.setTimeout(() => {
        if (typeof saved.tone === 'string' && REPLY_TONES.some((option) => option.value === saved.tone)) setTone(saved.tone)
        if (typeof saved.language === 'string') setLanguageOverride(saved.language)
      }, 0)
    } catch { /* malformed per-workspace preferences are ignored */ }
    return () => window.clearTimeout(timer)
  }, [accountKey])

  React.useEffect(() => {
    let cancelled = false
    fetch('/api/products').then((res) => { if (!res.ok) throw new Error('products-load-failed'); return res.json() }).then((data) => {
      if (cancelled) return
      if (Array.isArray(data.products)) {
        setProducts(data.products)
        if (initialProductId && data.products.some((product: ProductItem) => product.id === initialProductId)) setSelectedProductId(initialProductId)
      }
    }).catch(() => { if (!cancelled) setProductsLoadError(true) })
    void fetch('/api/conversations?mode=reply-bot').then((response) => response.ok ? response.json() : null).then((data) => { if (!cancelled && Array.isArray(data?.conversations)) setRecent(data.conversations) }).catch(() => {})
    void fetch('/api/reply-offers').then((response) => response.ok ? response.json() : null).then((data) => { if (!cancelled && Array.isArray(data?.offers)) setOffers(data.offers) }).catch(() => {})
    return () => { cancelled = true }
  }, [initialProductId])

  const sampleCurrency = React.useMemo(() => formatWorkspaceCurrency(25, currency, locale), [currency, locale])

  React.useEffect(() => {
    const timer = window.setTimeout(() => setNowTimestamp(Date.now()), 0)
    const interval = window.setInterval(() => setNowTimestamp(Date.now()), 60_000)
    return () => { window.clearTimeout(timer); window.clearInterval(interval) }
  }, [])

  async function saveOffer(event: React.FormEvent) {
    event.preventDefault()
    try {
      const response = await fetch('/api/reply-offers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: offerName, discount: offerDiscount, startDate: new Date(offerStart).toISOString(), endDate: new Date(offerEnd).toISOString() }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || tx('Could not save the offer.', 'تعذر حفظ العرض.', 'Impossible d’enregistrer l’offre.'))
      setOffers((current) => [data.offer, ...current]); setOfferName(''); setOfferDiscount('')
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : tx('Could not save the offer.', 'تعذر حفظ العرض.', 'Impossible d’enregistrer l’offre.')) }
  }

  async function approveOffer(offer: OfferItem) {
    try {
      const response = await fetch(`/api/reply-offers/${offer.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ approved: true }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || tx('Could not approve the offer.', 'تعذرت الموافقة على العرض.', 'Impossible d’approuver l’offre.'))
      setOffers((current) => current.map((item) => item.id === offer.id ? data.offer : item))
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : tx('Could not approve the offer.', 'تعذرت الموافقة على العرض.', 'Impossible d’approuver l’offre.')) }
  }

  function saveSettings(nextTone: string, nextLanguage: string | null) {
    try { localStorage.setItem(`mena-ai-reply-settings:${accountKey}`, JSON.stringify({ tone: nextTone, language: nextLanguage })) } catch { /* browser storage may be disabled */ }
  }

  function changeTone(value: string) { setTone(value); saveSettings(value, languageOverride) }
  function changeLanguage(value: string | null) { setLanguageOverride(value); saveSettings(tone, value) }

  async function generateReplies() {
    if (!canGenerate) return
    setError(''); setActionError(''); setIsGenerating(true); setRecords([])
    try {
      const response = await fetch('/api/generate-reply', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerMessage, customerName, privacyMode, channel: selectedChannel, customerLanguage: replyLanguage, tone, language: replyLanguageCode, darijaScript: replyLanguage === 'darija-latn' ? 'latin' : 'arabic', persuasive: isPersuasive, businessContext, productId: selectedProductId, offerId: selectedOfferId, count: 3 }),
      })
      const data = await response.json()
      if (response.status === 429 && data.errorCode === 'RATE_LIMIT') throw new Error(t('form.post.error.rateLimit'))
      if (!response.ok) throw new Error(resolveApiError(data, t))
      const sources = Array.isArray(data.sources) ? data.sources as Source[] : []
      const groundingProducts = Array.isArray(data.usedProducts) ? (data.usedProducts as ProductItem[]).map((product) => ({ ...product, currency: product.currency || currency })) : []
      const offers = sources.filter((source: Source) => source.type === 'offer')
      const generated = (data.replies as string[]).map((text, index) => {
        const warnings = findUncitedClaims(text, groundingProducts, offers, businessContext)
        if (isPersuasive && !isPersuasiveClaimAllowed(text, offers)) warnings.uncitedOffer = true
        return { text, language: replyLanguage, tone, status: 'generated' as const, sources, warnings, claimsConfirmed: !Object.values(warnings).some(Boolean), editing: false, channel: selectedChannel, clientKey: `${Date.now()}-${index}` }
      })
      const storedRows = Array.isArray(data.replyRecords) ? data.replyRecords as Array<{ id: string; reply_status: ReplyRecord['status']; claims_confirmed: boolean; reply_warnings: Record<string, boolean>; updated_at?: string }> : []
      if (storedRows.length !== generated.length) throw new Error(tx('The replies were generated but could not be saved. Apply the Reply Bot database migration and try again.', 'تم إنشاء الردود لكن تعذر حفظها. طبّق تحديث قاعدة بيانات روبوت الردود ثم أعد المحاولة.', 'Les réponses sont générées mais n’ont pas pu être enregistrées. Appliquez la migration Reply Bot puis réessayez.'))
      const saved = generated.map((reply, index) => ({ ...reply, id: storedRows[index].id, status: storedRows[index].reply_status, warnings: storedRows[index].reply_warnings || reply.warnings, claimsConfirmed: storedRows[index].claims_confirmed, updatedAt: storedRows[index].updated_at, privacyMode }))
      setRecords(saved)
      setRecent((current) => [...saved.map((reply) => ({ id: reply.id!, customer_name: privacyMode ? 'Customer' : customerName || 'Customer', customer_message: privacyMode ? '' : customerMessage, ai_reply: reply.text, channel: selectedChannel, reply_status: reply.status, reply_tone: tone, reply_language: reply.language, reply_sources: sources, reply_warnings: reply.warnings, claims_confirmed: reply.claimsConfirmed, privacy_mode: privacyMode, created_at: new Date().toISOString() })), ...current].slice(0, 10))
      if (data.expiredOfferWarning) setActionError(tx(`The offer “${data.expiredOfferWarning}” has expired and was not used.`, `انتهى العرض «${data.expiredOfferWarning}» ولم يُستخدم.`, `L’offre « ${data.expiredOfferWarning} » a expiré et n’a pas été utilisée.`))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('api.error.generateReplyFailed'))
    } finally { setIsGenerating(false) }
  }

  async function updateReply(index: number, action: 'approve' | 'edit' | 'mark-sent', payload: Record<string, unknown> = {}) {
    const item = records[index]
    if (!item?.id) return
    setActionBusyId(item.id); setActionError('')
    try {
      const response = await fetch(`/api/conversations/${item.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...payload }) })
      const data = await response.json()
      if (!response.ok) throw new Error(resolveApiError(data, t))
      const row = data.conversation
      setRecords((current) => current.map((reply, i) => i === index ? { ...reply, text: row.ai_reply, status: row.reply_status, warnings: row.reply_warnings || reply.warnings, claimsConfirmed: row.claims_confirmed, editing: false, updatedAt: row.updated_at, channel: row.channel } : reply))
      setRecent((current) => current.map((entry) => entry.id === item.id ? { ...entry, ai_reply: row.ai_reply, reply_status: row.reply_status, reply_warnings: row.reply_warnings, claims_confirmed: row.claims_confirmed, channel: row.channel, sent_at: row.sent_at } : entry))
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : tx('Could not update this reply.', 'تعذر تحديث هذا الرد.', 'Impossible de mettre à jour cette réponse.')) }
    finally { setActionBusyId('') }
  }

  async function copyReply(item: ReplyRecord) {
    if (!isReplyApprovedForCopy(item.status)) return
    try { await navigator.clipboard.writeText(item.text); setCopiedId(item.id || ''); window.setTimeout(() => setCopiedId(''), 1800) }
    catch { setActionError(t('form.reply.copyFailed')) }
  }

  async function removeConversation(id: string) {
    try {
      const response = await fetch(`/api/conversations/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error(tx('Could not delete this conversation.', 'تعذر حذف هذه المحادثة.', 'Impossible de supprimer cette conversation.'))
      setRecent((current) => current.filter((item) => item.id !== id))
      setRecords((current) => current.filter((item) => item.id !== id))
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : tx('Could not delete this conversation.', 'تعذر حذف هذه المحادثة.', 'Impossible de supprimer cette conversation.')) }
  }

  function openConversation(item: RecentConversation) {
    setCustomerName(item.customer_name || '')
    setCustomerMessage(item.customer_message || '')
    const language = item.reply_language || 'en'
    setLanguageOverride(language.startsWith('darija') ? language : language)
    if (item.reply_tone) setTone(item.reply_tone)
    setRecords(item.ai_reply ? [{ id: item.id, text: item.ai_reply, language, tone: item.reply_tone || 'Friendly', status: item.reply_status || 'generated', sources: item.reply_sources || [], warnings: item.reply_warnings || {}, claimsConfirmed: item.claims_confirmed ?? (item.reply_status === 'approved' || item.reply_status === 'sent'), editing: false, channel: normalizeReplyChannel(item.channel || selectedChannel), privacyMode: item.privacy_mode }] : [])
    setError('')
  }

  function startNew() { setCustomerMessage(''); setCustomerName(''); setBusinessContext(''); setRecords([]); setError(''); setActionError(''); setLanguageOverride(null) }

  async function handleQuickAddProduct(event: React.FormEvent) {
    event.preventDefault()
    if (!newProductName.trim()) return
    setIsAddingProduct(true); setProductError('')
    try {
      const response = await fetch('/api/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newProductName.trim(), price: newProductPrice ? Number(newProductPrice) : null, currency: newProductPrice ? newProductCurrency : null, stock_count: null, category: null }) })
      const data = await response.json()
      if (!response.ok) throw new Error(t('form.reply.productSaveFailed'))
      setProducts((current) => [data.product, ...current]); setSelectedProductId(data.product.id); setNewProductName(''); setNewProductPrice(''); setIsAddProductOpen(false)
    } catch (cause) { setProductError(cause instanceof Error ? cause.message : t('form.reply.productSaveFailed')) }
    finally { setIsAddingProduct(false) }
  }

  function setEditedText(index: number, text: string) {
    setRecords((current) => current.map((reply, i) => {
      if (i !== index) return reply
      const ownerContext = reply.sources.find((source) => source.name === 'Owner-provided context')?.content
      const warnings = findUncitedClaims(text, products, reply.sources.filter((source) => source.type === 'offer'), typeof ownerContext === 'string' ? ownerContext : businessContext)
      if (isPersuasive && !isPersuasiveClaimAllowed(text, reply.sources.filter((source) => source.type === 'offer'))) warnings.uncitedOffer = true
      return { ...reply, text, warnings, status: reply.status === 'approved' ? 'generated' : reply.status, claimsConfirmed: false }
    }))
  }

  const generateButton = <button type="button" onClick={generateReplies} disabled={!canGenerate} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/15 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"><Sparkles className="size-4" />{isGenerating ? tx('Generating replies…', 'جارٍ إنشاء الردود…', 'Génération des réponses…') : t('form.reply.generate')}</button>

  const stateLabel: Record<ReplyRecord['status'], string> = { generated: tx('Draft', 'مسودة', 'Brouillon'), approved: tx('Approved', 'تمت الموافقة', 'Approuvée'), sent: tx('Sent', 'تم الإرسال', 'Envoyée'), needs_review: tx('Needs review', 'تحتاج إلى مراجعة', 'À vérifier') }

  return <div className="grid gap-5 pb-24 md:pb-0">
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="order-2 grid content-start gap-4 lg:order-1" aria-label={tx('Reply drafting', 'صياغة الرد', 'Rédaction de réponse')}>
        <div className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-start gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10"><MessageCircle className="size-5 text-primary" /></span><div><h2 id="customer-message-heading" className="font-medium">{t('form.reply.customerMessage')}</h2><p className="text-xs text-muted-foreground">{t('form.reply.customerMessageHint')}</p></div></div>
          {customerMessage.trim() && <div className="mb-2 flex flex-wrap items-center gap-2"><span className="text-xs text-muted-foreground">{tx('Detected', 'تم الاكتشاف', 'Détectée')}:</span>{showDetectedChip && <span className="inline-flex min-h-8 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-3 text-xs text-primary">{LANGUAGE_LABELS[detectedLanguage]?.[['en', 'ar', 'fr'].indexOf(lang)] || LANGUAGE_NAMES[detectedLanguage]}<button type="button" onClick={() => setShowDetectedChip(false)} className="ms-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-primary/20" aria-label={tx('Remove detected language chip', 'إزالة شريحة اللغة المكتشفة', 'Retirer la langue détectée')}><X className="size-3" /></button></span>}</div>}
          <label htmlFor="customer-message" className="sr-only">{t('form.reply.customerMessage')}</label>
          <textarea id="customer-message" aria-labelledby="customer-message-heading" aria-required="true" maxLength={2000} value={customerMessage} onChange={(event) => { setCustomerMessage(event.target.value); setShowDetectedChip(true); if (languageOverride) setLanguageOverride(null) }} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && customerMessage.trim()) { event.preventDefault(); void generateReplies() } }} placeholder={tx('Example: Is this product available and how much is delivery?', 'مثال: هل المنتج متوفر وكم تكلفة التوصيل؟', 'Exemple : ce produit est-il disponible et combien coûte la livraison ?')} dir="auto" className="min-h-36 w-full resize-y rounded-xl border border-border bg-muted/25 p-4 text-sm leading-relaxed outline-none placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15" />
          <div className="mt-2 flex min-h-8 items-center justify-between gap-2 text-xs"><span className={usageCounterClass}>{customerMessage.length} / 2000{customerMessage.length >= 1800 ? ` · ${tx('Approaching the limit', 'اقتربت من الحد', 'Limite bientôt atteinte')}` : ''}</span>{customerMessage && <button type="button" onClick={() => { setCustomerMessage(''); setRecords([]) }} className="min-h-11 rounded-md px-3 text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{tx('Clear', 'مسح', 'Effacer')}</button>}</div>
          <p className="mt-1 text-xs text-muted-foreground">{tx('Paste a WhatsApp message, including emoji and line breaks. Ctrl+Enter / Cmd+Enter to generate.', 'الصق رسالة واتساب بما فيها الرموز التعبيرية وفواصل الأسطر. Ctrl+Enter / Cmd+Enter للإنشاء.', 'Collez un message WhatsApp, avec emojis et retours à la ligne. Ctrl+Entrée / Cmd+Entrée pour générer.')}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(180px,1fr)_minmax(0,2fr)]">
            <label className="grid gap-1 text-xs font-medium"><span>{tx('Reply channel', 'قناة الرد', 'Canal de réponse')}</span><select value={selectedChannel} onChange={(event) => setSelectedChannel(event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{CHANNELS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <label className="grid gap-1 text-xs font-medium"><span>{t('form.inbox.customerName')} · {t('form.common.optional')}</span><input type="text" autoComplete="name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" /></label>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-border/70 bg-muted/15 p-3"><input id="reply-privacy" type="checkbox" checked={privacyMode} onChange={(event) => setPrivacyMode(event.target.checked)} className="size-4 accent-primary" /><label htmlFor="reply-privacy" className="text-xs leading-relaxed">{tx('Privacy mode: store a hash instead of the customer message text.', 'وضع الخصوصية: احفظ بصمة للرسالة بدلًا من نصها.', 'Mode confidentialité : enregistrer une empreinte au lieu du texte du message.')}</label></div>
          <div className="mt-4">{generateButton}<p className="mt-2 min-h-4 text-xs text-muted-foreground" aria-live="polite">{!customerMessage.trim() ? tx('Paste a customer message to continue.', 'الصق رسالة العميل للمتابعة.', 'Collez un message client pour continuer.') : customerMessage.length >= 2000 ? tx('Message limit reached (2000 characters).', 'تم بلوغ الحد الأقصى (2000 حرف).', 'Limite atteinte (2000 caractères).') : ''}</p></div>
        </div>

        <section className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm" aria-label={tx('Product grounding', 'الاستناد إلى المنتجات', 'Informations produits')}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 font-semibold"><Package className="size-4 text-primary" />{t('form.reply.productSelector')}</div><button type="button" onClick={() => setIsAddProductOpen((value) => !value)} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-medium text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{isAddProductOpen ? <X className="size-4" /> : <Plus className="size-4" />}{isAddProductOpen ? t('common.closeMenu') : t('form.reply.addProductQuick')}</button></div>
          <label htmlFor="product-grounding" className="mb-1 block text-xs text-muted-foreground">{tx('Select a product to ground facts. Unknown facts will be flagged for review.', 'اختر منتجًا للاستناد إلى معلوماته. ستظهر المعلومات غير المعروفة للمراجعة.', 'Choisissez un produit pour vérifier les faits. Les informations inconnues seront signalées.')}</label>
          <select id="product-grounding" value={selectedProductId} onChange={(event) => setSelectedProductId(event.target.value)} className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><option value="all">{t('form.reply.allProducts')}</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}{product.price != null ? ` · ${formatWorkspaceCurrency(product.price, product.currency || currency, locale)}` : ''}</option>)}</select>
          <label htmlFor="approved-offer" className="mt-3 mb-1 block text-xs font-medium">{tx('Approved offer', 'العرض المعتمد', 'Offre approuvée')}</label><select id="approved-offer" value={selectedOfferId} onChange={(event) => setSelectedOfferId(event.target.value)} className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><option value="relevant">{tx('Use relevant approved offers', 'استخدم العروض المعتمدة المناسبة', 'Utiliser les offres approuvées pertinentes')}</option><option value="none">{tx('Do not use an offer', 'عدم استخدام عرض', 'Ne pas utiliser d’offre')}</option>{offers.map((offer) => { const expired = Date.parse(offer.end_date) < nowTimestamp; return <option key={offer.id} value={offer.id} disabled={!offer.is_approved || expired}>{offer.name}{offer.discount ? ` · ${offer.discount}` : ''}{!offer.is_approved ? ` · ${tx('Draft', 'مسودة', 'Brouillon')}` : expired ? ` · ${tx('Expired', 'منتهي', 'Expirée')}` : ''}</option> })}</select>
          {productsLoadError && <p role="status" className="mt-2 text-xs text-amber-600">{t('form.reply.productsLoadFailed')}</p>}
          {isAddProductOpen && <form onSubmit={handleQuickAddProduct} className="mt-3 grid gap-3 rounded-xl border border-border bg-muted/15 p-4 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium">{t('form.reply.productName')}<input required value={newProductName} onChange={(event) => setNewProductName(event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm" /></label>
            <div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-xs font-medium">{t('form.reply.productPrice')}<input type="number" min="0" step="any" value={newProductPrice} onChange={(event) => setNewProductPrice(event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-border bg-background px-3 text-sm" /></label><label className="grid gap-1 text-xs font-medium">{t('form.reply.productCurrency')}<select value={newProductCurrency} onChange={(event) => setNewProductCurrency(event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-2 text-sm">{CURRENCIES.map((code) => <option key={code}>{code}</option>)}</select></label></div>
            {productError && <p role="alert" className="text-xs text-destructive sm:col-span-2">{productError}</p>}
            <button type="submit" disabled={isAddingProduct || !newProductName.trim()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50 sm:col-span-2">{isAddingProduct ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}{t('form.reply.saveProduct')}</button>
          </form>}
          <label htmlFor="business-context" className="mt-4 mb-1 block text-xs font-medium">{t('form.reply.businessContext')} <span className="font-normal text-muted-foreground">({t('form.common.optional')})</span></label>
          <textarea id="business-context" value={businessContext} maxLength={AI_CONTEXT_FIELD_LIMITS.replyOwnerContext} onChange={(event) => setBusinessContext(event.target.value)} placeholder={tx(`Approved business policies, hours, delivery terms${currency ? ` (${currency})` : ''}…`, 'سياسات النشاط المعتمدة وساعات العمل والتوصيل…', 'Politiques validées, horaires, livraison…')} className="min-h-20 w-full resize-y rounded-lg border border-border bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
          <p className="text-end text-xs text-muted-foreground">{t('form.reply.aiContextCharacterCount', { count: String(businessContext.length), max: String(AI_CONTEXT_FIELD_LIMITS.replyOwnerContext) })}</p>
          <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-xs text-muted-foreground">{t('form.reply.aiContextDisclosure')}</div>
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-muted/20 p-3 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />{tx('Replies use only catalog, approved offers, and the business profile. Missing facts are marked for owner review.', 'تستخدم الردود الكتالوج والعروض المعتمدة وملف النشاط فقط. تُعلَّم المعلومات الناقصة لمراجعتها.', 'Les réponses utilisent le catalogue, les offres approuvées et le profil. Les faits manquants sont signalés.')}</div>
        </section>
      </section>

      <aside className="order-1 grid content-start gap-4 lg:order-2" aria-label={tx('Reply settings and recent conversations', 'إعدادات الرد والمحادثات الأخيرة', 'Paramètres et conversations récentes')}>
        <section className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm">
          <h2 className="font-semibold">{t('form.reply.settings')}</h2><p className="mt-1 text-xs text-muted-foreground">{t('form.reply.settingsHint')}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-1">
            <OptionChips label={t('form.post.tone')} value={tone} options={REPLY_TONES} onChange={changeTone} t={t} />
            <div className="grid gap-2"><div className="flex items-center justify-between gap-2"><label htmlFor="reply-language" className="text-sm font-medium">{t('form.post.language')}</label>{showDetectedChip && customerMessage.trim() && <button type="button" onClick={() => setShowDetectedChip(false)} className="min-h-11 rounded-full border border-primary/25 bg-primary/10 px-3 text-[11px] text-primary">{tx('Detected', 'مكتشفة', 'Détectée')}: {LANGUAGE_LABELS[detectedLanguage]?.[['en', 'ar', 'fr'].indexOf(lang)]}</button>}</div><select id="reply-language" value={replyLanguage} onChange={(event) => changeLanguage(event.target.value === detectedLanguage ? null : event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{Object.entries(LANGUAGE_LABELS).map(([value, labels]) => <option key={value} value={value}>{labels[['en', 'ar', 'fr'].indexOf(lang)]}</option>)}</select>{isDarija && <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">{tx('Draft: review recommended. A native reviewer must approve Darija quality.', 'مسودة: يُنصح بالمراجعة. يجب أن يراجع متحدث أصلي جودة الدارجة.', 'Brouillon : révision recommandée. Un locuteur natif doit valider la derja.')}</p>}</div>
          </div>
          {isPersuasive && <p className="mt-4 rounded-lg border border-primary/25 bg-primary/5 p-3 text-xs leading-relaxed">{tx('Replies will not promise results, discounts, or delivery dates unless they are in your approved data.', 'لن تعد الردود بنتائج أو خصومات أو مواعيد توصيل إلا إذا كانت ضمن بياناتك المعتمدة.', 'Les réponses ne promettront pas de résultats, remises ou dates de livraison sans données approuvées.')}</p>}
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-4" />{tx(`Customer messages are kept for ${retentionDays} days.`, `تُحفظ رسائل العملاء لمدة ${retentionDays} يومًا.`, `Les messages clients sont conservés ${retentionDays} jours.`)}</p>
        </section>

        <section className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm">
          <h2 className="font-semibold">{tx('Approved offers', 'العروض المعتمدة', 'Offres approuvées')}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{tx('Only owner-approved active offers can be used in reply drafts.', 'لا تُستخدم في الردود إلا العروض النشطة التي وافق عليها المالك.', 'Seules les offres actives approuvées par le propriétaire peuvent être utilisées.')}</p>
          <form onSubmit={saveOffer} className="mt-3 grid gap-2">
            <label className="grid gap-1 text-xs">{tx('Offer name', 'اسم العرض', 'Nom de l’offre')}<input required maxLength={120} value={offerName} onChange={(event) => setOfferName(event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-3" /></label>
            <label className="grid gap-1 text-xs">{tx('Offer terms or discount', 'شروط العرض أو الخصم', 'Conditions ou remise')}<input value={offerDiscount} onChange={(event) => setOfferDiscount(event.target.value)} placeholder="20% off" className="min-h-11 rounded-lg border border-border bg-background px-3" /></label>
            <div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-xs">{tx('Starts', 'يبدأ', 'Début')}<input required type="datetime-local" value={offerStart} onChange={(event) => setOfferStart(event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-border bg-background px-2" /></label><label className="grid gap-1 text-xs">{tx('Expires', 'ينتهي', 'Expiration')}<input required type="datetime-local" value={offerEnd} onChange={(event) => setOfferEnd(event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-border bg-background px-2" /></label></div>
            <button type="submit" className="min-h-11 rounded-lg border border-border text-xs font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{tx('Save offer as draft', 'حفظ العرض كمسودة', 'Enregistrer comme brouillon')}</button>
          </form>
          <ul className="mt-3 grid gap-2">{offers.slice(0, 5).map((offer) => { const active = offer.is_approved && Date.parse(offer.start_date) <= nowTimestamp && Date.parse(offer.end_date) >= nowTimestamp; const expired = Date.parse(offer.end_date) < nowTimestamp; return <li key={offer.id} className="flex items-center justify-between gap-2 rounded-lg border border-border/70 p-2"><span className="min-w-0"><span className="block truncate text-xs font-medium">{offer.name}</span><span className="block text-[10px] text-muted-foreground">{offer.discount || tx('Offer terms saved', 'تم حفظ شروط العرض', 'Conditions enregistrées')} · {expired ? tx('Expired', 'منتهي', 'Expirée') : offer.is_approved ? (active ? tx('Approved and active', 'معتمد ونشط', 'Approuvée et active') : tx('Approved, not active yet', 'معتمد ولم يبدأ بعد', 'Approuvée, pas encore active')) : tx('Draft', 'مسودة', 'Brouillon')}</span></span>{!offer.is_approved && <button type="button" onClick={() => void approveOffer(offer)} className="min-h-11 shrink-0 rounded-md bg-primary/10 px-2 text-[10px] font-semibold text-primary">{tx('Approve', 'اعتماد', 'Approuver')}</button>}</li> })}</ul>
        </section>

        <section className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-semibold">{tx('Recent conversations', 'المحادثات الأخيرة', 'Conversations récentes')}</h2><button type="button" onClick={startNew} className="min-h-11 rounded-lg px-3 text-xs font-semibold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{tx('Start new', 'ابدأ محادثة جديدة', 'Nouvelle conversation')}</button></div>
          <button type="button" disabled title={tx('Inbox integration coming soon', 'ربط صندوق الوارد قريبًا', 'Connexion de la boîte de réception bientôt')} className="mb-3 min-h-11 w-full rounded-lg border border-dashed border-border text-xs text-muted-foreground disabled:opacity-60">{tx('Open from Inbox · Coming soon', 'فتح من الوارد · قريبًا', 'Ouvrir depuis la boîte · bientôt')}</button>
          {recent.length === 0 ? <p className="rounded-lg bg-muted/20 p-3 text-xs text-muted-foreground">{tx('Generated replies will appear here for up to', 'ستظهر الردود التي تم إنشاؤها هنا لمدة تصل إلى', 'Les réponses générées apparaîtront ici pendant') } {retentionDays} {tx('days.', 'يومًا.', 'jours.')}</p> : <ul className="grid gap-2">{recent.slice(0, 10).map((item) => <li key={item.id} className="flex items-center gap-1"><button type="button" onClick={() => openConversation(item)} className="min-h-11 min-w-0 flex-1 rounded-lg border border-border/70 px-3 py-2 text-start hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className="block truncate text-xs font-medium">{item.customer_name || tx('Customer', 'عميل', 'Client')}</span><span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{item.privacy_mode ? tx('Message hidden by privacy mode', 'الرسالة مخفية بوضع الخصوصية', 'Message masqué par la confidentialité') : item.customer_message || tx('No message text available', 'لا يوجد نص للرسالة', 'Texte indisponible')}</span><span className="mt-1 inline-flex items-center gap-1 text-[10px] text-muted-foreground"><StatusIcon status={item.reply_status || 'generated'} />{stateLabel[item.reply_status || 'generated']}</span></button><button type="button" onClick={() => void removeConversation(item.id)} aria-label={tx('Delete conversation', 'حذف المحادثة', 'Supprimer la conversation')} className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Trash2 className="size-4" /></button></li>)}</ul>}
        </section>
      </aside>
    </div>

    {error && <FormFeedback className="p-4">{error}</FormFeedback>}
    {actionError && <FormFeedback variant="notice" className="p-4">{actionError}</FormFeedback>}
    <section className="grid gap-4" aria-label={tx('Suggested replies', 'الردود المقترحة', 'Réponses suggérées')} aria-live="polite">
      {isGenerating && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={tx('Generating three reply suggestions', 'جارٍ إنشاء ثلاثة اقتراحات للرد', 'Génération de trois réponses')} aria-busy="true">{[0,1,2].map((item) => <div key={item} className="min-h-64 animate-pulse rounded-2xl border border-border bg-card p-5 motion-reduce:animate-none"><div className="mb-5 h-4 w-2/5 rounded bg-muted" /><div className="grid gap-3"><div className="h-3 w-full rounded bg-muted" /><div className="h-3 w-11/12 rounded bg-muted" /><div className="h-3 w-4/5 rounded bg-muted" /><div className="h-3 w-3/5 rounded bg-muted" /></div><div className="mt-10 h-10 rounded bg-muted/80" /></div>)}</div>}
      {!isGenerating && visibleReplies.length > 0 && <><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{t('form.reply.suggested')}</h2><span className="text-xs text-muted-foreground">{visibleReplies.length} {tx('suggestions', 'اقتراحات', 'suggestions')}</span></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visibleReplies.map((item, index) => {
        const needsClaimReview = hasUnresolvedClaims(item.warnings, item.claimsConfirmed)
        const copyDisabled = !isReplyApprovedForCopy(item.status)
        const unsupportedWarnings = Object.values(item.warnings).some(Boolean)
        const state = item.status
        return <article key={item.id || index} className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-2"><span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"><Sparkles className="size-3.5" />{tx('AI-generated', 'تم إنشاؤه بالذكاء الاصطناعي', 'Généré par IA')}</span><span className={cn('inline-flex min-h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium', state === 'approved' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : state === 'sent' ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300' : 'bg-muted text-muted-foreground')}><StatusIcon status={state} />{stateLabel[state]}</span></header>
          <div className="mt-3 flex flex-wrap gap-1.5"><span className="rounded-full bg-muted px-2.5 py-1 text-[11px]">{LANGUAGE_LABELS[item.language]?.[['en', 'ar', 'fr'].indexOf(lang)] || LANGUAGE_NAMES[item.language]}</span><span className="rounded-full bg-muted px-2.5 py-1 text-[11px]">{item.tone}</span>{item.language.startsWith('darija') && <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-800 dark:text-amber-200">{tx('Draft: review recommended', 'مسودة: يُنصح بالمراجعة', 'Brouillon : révision recommandée')}</span>}</div>
          <div className="mt-4 min-h-32 flex-1"><label htmlFor={`reply-text-${index}`} className="sr-only">{tx('Suggested reply text', 'نص الرد المقترح', 'Texte de la réponse')}</label><textarea id={`reply-text-${index}`} value={item.text} readOnly={!item.editing} onChange={(event) => setEditedText(index, event.target.value)} dir={item.language === 'ar' || item.language === 'darija-ar' ? 'rtl' : 'auto'} className={cn('min-h-32 w-full resize-y rounded-lg border border-transparent bg-transparent p-1 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-primary', (item.language === 'ar' || item.language === 'darija-ar') && 'text-right font-arabic', item.editing && 'border-border bg-muted/20')} /></div>
          {item.sources.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5" aria-label={tx('Reply sources', 'مصادر الرد', 'Sources de la réponse')}>{item.sources.map((source, sourceIndex) => <span key={`${source.type}-${source.id || source.name}-${sourceIndex}`} className="rounded-md border border-border/70 bg-muted/30 px-2 py-1 text-[10px] leading-relaxed">{source.type === 'product' ? tx(`Product: ${source.name}`, `المنتج: ${source.name}`, `Produit : ${source.name}`) : source.type === 'offer' ? tx(`Offer: ${source.name} (expires ${source.end_date ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(source.end_date)) : '—'})`, `العرض: ${source.name} (ينتهي ${source.end_date ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(source.end_date)) : '—'})`, `Offre : ${source.name} (expire le ${source.end_date ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(source.end_date)) : '—'})`) : tx('Business context', 'سياق النشاط', 'Contexte professionnel')}{source.type === 'product' && source.price != null && <span className="ms-1">· {tx('Price: from catalog', 'السعر: من الكتالوج', 'Prix : catalogue')}</span>}</span>)}</div>}
          {unsupportedWarnings && <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-100"><p>{tx('Not found in your catalog. Check before sending.', 'غير موجود في كتالوجك. تحقق قبل الإرسال.', 'Introuvable dans votre catalogue. Vérifiez avant l’envoi.')}</p><label className="mt-2 flex min-h-11 items-center gap-2"><input type="checkbox" checked={item.claimsConfirmed} onChange={(event) => setRecords((current) => current.map((reply, i) => i === index ? { ...reply, claimsConfirmed: event.target.checked } : reply))} className="size-4 accent-primary" />{tx('I checked this claim and confirm it is accurate.', 'تحققت من هذه المعلومة وأؤكد صحتها.', 'J’ai vérifié cette affirmation et je la confirme.')}</label></div>}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px]"><span className="text-muted-foreground">{t('form.common.chars', { count: String(item.text.length) })}</span>{item.updatedAt && <time dateTime={item.updatedAt} className="text-muted-foreground">{new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.updatedAt))}</time>}</div>
          {item.editing && <div className="mt-3 flex gap-2"><button type="button" onClick={() => void updateReply(index, 'edit', { aiReply: item.text })} disabled={actionBusyId === item.id} className="min-h-11 flex-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">{actionBusyId === item.id ? <Loader2 className="mx-auto size-4 animate-spin" /> : tx('Save edit', 'حفظ التعديل', 'Enregistrer')}</button><button type="button" onClick={() => setRecords((current) => current.map((reply, i) => i === index ? { ...reply, text: reply.originalText || reply.text, ...(reply.originalState || {}), editing: false } : reply))} className="min-h-11 rounded-lg border border-border px-3 text-xs">{tx('Cancel', 'إلغاء', 'Annuler')}</button></div>}
          {!item.editing && <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" disabled={item.status === 'sent'} onClick={() => setRecords((current) => current.map((reply, i) => i === index ? { ...reply, editing: true, originalText: reply.text, originalState: { status: reply.status, claimsConfirmed: reply.claimsConfirmed, warnings: reply.warnings } } : reply))} className="min-h-11 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50">{tx('Edit', 'تعديل', 'Modifier')}</button><button type="button" onClick={() => void updateReply(index, 'approve', { claimsReviewed: !needsClaimReview || item.claimsConfirmed })} disabled={actionBusyId === item.id || item.status === 'sent' || needsClaimReview} className="min-h-11 rounded-lg border border-primary/40 bg-primary/5 px-3 text-xs font-semibold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50">{tx('Approve', 'موافقة', 'Approuver')}</button></div>}
          <div className="mt-2 grid grid-cols-2 gap-2"><button type="button" onClick={() => void copyReply(item)} disabled={copyDisabled} title={copyDisabled ? tx('Approve this reply first so you review AI output before copying.', 'وافق على هذا الرد أولًا لمراجعته قبل النسخ.', 'Approuvez d’abord cette réponse pour la vérifier avant de la copier.') : tx('Copy approved reply', 'نسخ الرد المعتمد', 'Copier la réponse approuvée')} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-muted px-3 text-xs font-medium hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-45"><Copy className="size-3.5" />{copiedId === item.id ? t('form.common.copied') : t('form.common.copy')}</button><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-1"><select aria-label={tx('Channel to mark as sent', 'قناة الإرسال', 'Canal d’envoi')} value={normalizeReplyChannel(item.channel)} onChange={(event) => { setActionError(''); setRecords((current) => current.map((reply, i) => i === index ? { ...reply, channel: normalizeReplyChannel(event.target.value) } : reply)) }} className="min-w-0 rounded-lg border border-border bg-background px-2 text-[11px]" disabled={item.status === 'sent'}>{CHANNELS.map((channel) => <option key={channel.value} value={channel.value}>{channel.label}</option>)}</select><button type="button" onClick={() => void updateReply(index, 'mark-sent', { channel: normalizeReplyChannel(item.channel) })} aria-label="Mark as sent" disabled={item.status !== 'approved' || actionBusyId === item.id} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg border border-border px-2 text-xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-45" title={tx('Records that you sent it manually; nothing is sent automatically.', 'يسجل أنك أرسلته يدويًا؛ لا يتم الإرسال تلقائيًا.', 'Enregistre votre envoi manuel, aucun envoi automatique.')}>{item.status === 'sent' ? <Check className="size-4" /> : <Send className="size-3.5" />}</button></div></div>
        </article>
      })}</div></>}
      {!isGenerating && visibleReplies.length === 0 && !error && <section className="rounded-2xl border border-border bg-card p-5" aria-label={tx('Example reply sample', 'مثال على الرد', 'Exemple de réponse')}><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{tx('Example · Sample only', 'مثال · عينة فقط', 'Exemple · échantillon uniquement')}</h2><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{tx('SAMPLE', 'عينة', 'EXEMPLE')}</span></div><div className="grid gap-3 md:grid-cols-2"><div className="rounded-xl border border-border/70 bg-muted/20 p-4"><p className="mb-2 text-xs font-medium text-muted-foreground">{tx('Customer message', 'رسالة العميل', 'Message client')}</p><p dir="auto" className="text-sm">{tx('Hello, how much is your placeholder product and when can I receive it?', 'مرحبًا، كم سعر المنتج التجريبي ومتى يمكنني استلامه؟', 'Bonjour, quel est le prix de notre produit exemple et quand puis-je le recevoir ?')}</p></div><div className="rounded-xl border border-primary/25 bg-primary/5 p-4"><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary"><Sparkles className="size-3.5" />{tx('Sample reply', 'رد تجريبي', 'Réponse exemple')}</div><p dir="auto" className="text-sm">{tx(`Thanks for asking! Please check the current ${sampleCurrency} price and availability with us before ordering.`, `شكرًا لسؤالك! يُرجى التواصل معنا للتأكد من السعر الحالي (${sampleCurrency}) والتوفر قبل الطلب.`, `Merci pour votre message ! Contactez-nous pour confirmer le prix actuel (${sampleCurrency}) et la disponibilité avant commande.`)}</p><div className="mt-3 flex flex-wrap gap-1.5"><span className="rounded-md border border-border/70 bg-card px-2 py-1 text-[10px]">{tx('Product: placeholder product', 'المنتج: منتج تجريبي', 'Produit : exemple')}</span><span className="rounded-md border border-border/70 bg-card px-2 py-1 text-[10px]">{tx('Business context', 'سياق النشاط', 'Contexte professionnel')}</span></div></div></div><p className="mt-3 text-xs text-muted-foreground">{tx('This is a sample. Your replies use your catalog and business data.', 'هذه عينة. تستخدم ردودك الكتالوج وبيانات نشاطك.', 'Ceci est un exemple. Vos réponses utilisent votre catalogue et vos données.')}</p></section>}
    </section>
    {customerMessage.trim() && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur md:hidden">{generateButton}</div>}
  </div>
}

function StatusIcon({ status }: { status: ReplyRecord['status'] }) {
  if (status === 'approved') return <Check className="size-3.5" aria-hidden="true" />
  if (status === 'sent') return <Send className="size-3.5" aria-hidden="true" />
  if (status === 'needs_review') return <Clock3 className="size-3.5" aria-hidden="true" />
  return <Clipboard className="size-3.5" aria-hidden="true" />
}

function OptionChips({ label, value, options, onChange, t }: { label: string; value: string; options: readonly { value: string; key: TranslationKey }[]; onChange: (value: string) => void; t: (key: TranslationKey, params?: Record<string, string>) => string }) {
  return <fieldset className="grid gap-2"><legend className="text-sm font-medium">{label}</legend><div className="flex flex-wrap gap-1.5">{options.map((option) => <button key={option.value} type="button" onClick={() => onChange(option.value)} aria-pressed={value === option.value} className={cn('inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2', value === option.value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground ring-1 ring-inset ring-border/70 hover:text-foreground')}>{t(option.key)}</button>)}</div></fieldset>
}
