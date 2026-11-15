'use client'

import * as React from 'react'
import {
  Check,
  Copy,
  Loader2,
  MessageCircle,
  Package,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useApp } from '@/components/providers'
import { CONTENT_LANGUAGES, REPLY_TONES } from '@/lib/form-options'
import type { TranslationKey } from '@/lib/i18n'
import { resolveApiError } from '@/lib/resolve-api-message'
import { cn } from '@/lib/utils'

type ProductItem = {
  id: string
  name: string
  price: number | null
  currency: string | null
  stock_count?: number | null
  category?: string | null
}

export function ReplyBotForm({ initialProductId }: { initialProductId?: string }) {
  const { t } = useApp()
  const [customerMessage, setCustomerMessage] = React.useState('')
  const [customerName, setCustomerName] = React.useState('')
  const [businessContext, setBusinessContext] = React.useState('')
  const [tone, setTone] = React.useState<string>(REPLY_TONES[0].value)
  const [language, setLanguage] = React.useState<string>(CONTENT_LANGUAGES[0].value)
  const [replies, setReplies] = React.useState<string[]>([])
  const [editableReplies, setEditableReplies] = React.useState<string[]>([])
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [error, setError] = React.useState('')
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null)
  const [savedIndex, setSavedIndex] = React.useState<number | null>(null)
  const [savingIndex, setSavingIndex] = React.useState<number | null>(null)
  const [actionError, setActionError] = React.useState('')
  const [productError, setProductError] = React.useState('')
  const [productsLoadError, setProductsLoadError] = React.useState(false)

  // Product Catalog Grounding State
  const [products, setProducts] = React.useState<ProductItem[]>([])
  const [selectedProductId, setSelectedProductId] = React.useState<string>('all')
  const [usedProducts, setUsedProducts] = React.useState<
    Array<{ id?: string; name: string; price: number | null; currency: string | null; inStock?: boolean }>
  >([])
  const [isAddProductOpen, setIsAddProductOpen] = React.useState(false)
  const [newProductName, setNewProductName] = React.useState('')
  const [newProductPrice, setNewProductPrice] = React.useState('')
  const [newProductCurrency, setNewProductCurrency] = React.useState('')
  const [isAddingProduct, setIsAddingProduct] = React.useState(false)

  // Fetch verified products on mount
  React.useEffect(() => {
    fetch('/api/products')
      .then((res) => {
        if (!res.ok) throw new Error('products-load-failed')
        return res.json()
      })
      .then((data) => {
        if (Array.isArray(data.products)) {
          setProducts(data.products)
          if (initialProductId && data.products.some((product: ProductItem) => product.id === initialProductId)) {
            setSelectedProductId(initialProductId)
          }
        }
      })
      .catch(() => setProductsLoadError(true))
  }, [initialProductId])

  const languageCode =
    CONTENT_LANGUAGES.find((l) => l.value === language)?.code ?? 'ar'

  const customerPlaceholder =
    languageCode === 'ar'
      ? t('form.reply.customerPlaceholder.ar')
      : languageCode === 'fr'
        ? t('form.reply.customerPlaceholder.fr')
        : t('form.reply.customerPlaceholder.en')

  const generateReplies = React.useCallback(async () => {
    if (!customerMessage.trim()) return
    const hasEdits = editableReplies.some((reply, index) => reply !== replies[index])
    if (hasEdits && !window.confirm(t('form.reply.replaceWarning'))) return
    setError('')
    setActionError('')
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
          productId: selectedProductId,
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
      setEditableReplies(data.replies)
      if (Array.isArray(data.usedProducts)) {
        setUsedProducts(data.usedProducts)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('api.error.generateReplyFailed'))
    } finally {
      setIsGenerating(false)
    }
  }, [businessContext, customerMessage, editableReplies, language, replies, selectedProductId, t, tone])

  const copyReply = React.useCallback(async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text)
      setActionError('')
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(null), 2000)
    } catch {
      setActionError(t('form.reply.copyFailed'))
    }
  }, [t])

  const saveToInbox = React.useCallback(
    async (reply: string, index: number) => {
      setSavingIndex(index)
      setActionError('')
      try {
        const response = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: customerName.trim() || t('form.reply.unknownCustomer'),
            customerMessage,
            aiReply: reply,
            channel: 'manual',
            tags: ['reply_bot'],
          }),
        })

        if (response.ok) {
          setSavedIndex(index)
          setTimeout(() => setSavedIndex(null), 3000)
        } else {
          setActionError(t('form.reply.saveFailed'))
        }
      } catch {
        setActionError(t('form.reply.saveFailed'))
      } finally {
        setSavingIndex(null)
      }
    },
    [customerMessage, customerName, t],
  )

  const handleQuickAddProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newProductName.trim()) return
    if (newProductPrice && !newProductCurrency.trim()) {
      setProductError(t('form.reply.currencyRequired'))
      return
    }
    setIsAddingProduct(true)
    setProductError('')
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newProductName.trim(),
          price: newProductPrice ? Number(newProductPrice) : null,
          currency: newProductCurrency.trim() || null,
          stock_count: null,
          category: null,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.product) {
          setProducts((prev) => [data.product, ...prev])
          setSelectedProductId(data.product.id)
          setNewProductName('')
          setNewProductPrice('')
          setNewProductCurrency('')
          setIsAddProductOpen(false)
        }
      } else {
        setProductError(t('form.reply.productSaveFailed'))
      }
    } catch {
      setProductError(t('form.reply.productSaveFailed'))
    } finally {
      setIsAddingProduct(false)
    }
  }

  const isArabic = language === 'Arabic'

  return (
    <div className="grid gap-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Left Column: Inquiry + Product Grounding */}
        <div className="space-y-6">
          {/* Customer Message Card */}
          <div className="rounded-2xl border border-border/50 bg-card shadow-sm">
            <div className="border-b border-border/50 p-5">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-500/5">
                  <MessageCircle className="size-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 id="customer-message-label" className="font-medium text-foreground">{t('form.reply.customerMessage')} <span className="text-xs font-normal text-muted-foreground">({t('form.common.required')})</span></h3>
                  <p className="text-xs text-muted-foreground">{t('form.reply.customerMessageHint')}</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <textarea
                id="customer-message"
                aria-labelledby="customer-message-label"
                aria-required="true"
                value={customerMessage}
                suppressHydrationWarning
                onChange={(e) => setCustomerMessage(e.target.value)}
                placeholder={customerPlaceholder}
                className="min-h-[140px] w-full resize-none rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed outline-none transition-all placeholder:text-muted-foreground/50 focus:border-primary focus:ring-4 focus:ring-primary/10"
                dir={isArabic ? 'rtl' : 'ltr'}
              />
              <div className="mt-3 grid gap-1.5">
                <label htmlFor="customer-name" className="text-xs font-medium text-foreground">
                  {t('form.inbox.customerName')} <span className="font-normal text-muted-foreground">({t('form.common.optional')})</span>
                </label>
                <input
                  id="customer-name"
                  type="text"
                  dir="auto"
                  autoComplete="name"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>

              {/* Product Catalog Grounding Selector */}
              <div className="mt-4 rounded-xl border border-border/60 bg-muted/15 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Package className="size-3.5 text-primary" />
                    {t('form.reply.productSelector')}
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddProductOpen(!isAddProductOpen)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    {isAddProductOpen ? <X className="size-3" /> : <Plus className="size-3" />}
                    {isAddProductOpen ? t('common.closeMenu') : t('form.reply.addProductQuick')}
                  </button>
                </div>

                {/* Inline Quick Add Product */}
                {isAddProductOpen && (
                  <form
                    onSubmit={handleQuickAddProduct}
                    className="mb-3 rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2.5"
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label htmlFor="quick-product-name" className="grid gap-1 text-xs font-medium">
                        <span>{t('form.reply.productName')} <span className="text-destructive">{t('form.common.required')}</span></span>
                        <input
                          id="quick-product-name"
                          type="text"
                          required
                          value={newProductName}
                          onChange={(e) => setNewProductName(e.target.value)}
                          className="h-9 rounded-lg border border-border bg-background px-2.5 text-sm font-normal outline-none focus:border-primary"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label htmlFor="quick-product-price" className="grid gap-1 text-xs font-medium">
                          <span>{t('form.reply.productPrice')} <span className="font-normal text-muted-foreground">({t('form.common.optional')})</span></span>
                          <input
                            id="quick-product-price"
                            type="number"
                            min="0"
                            step="any"
                            inputMode="decimal"
                            value={newProductPrice}
                            onChange={(e) => setNewProductPrice(e.target.value)}
                            className="h-9 min-w-0 rounded-lg border border-border bg-background px-2.5 text-sm font-normal outline-none focus:border-primary"
                          />
                        </label>
                        <label htmlFor="quick-product-currency" className="grid gap-1 text-xs font-medium">
                          <span>{t('form.reply.productCurrency')} <span className="font-normal text-muted-foreground">({newProductPrice ? t('form.common.required') : t('form.common.optional')})</span></span>
                          <input
                            id="quick-product-currency"
                            type="text"
                            dir="ltr"
                            autoCapitalize="characters"
                            value={newProductCurrency}
                            onChange={(e) => setNewProductCurrency(e.target.value)}
                            className="h-9 min-w-0 rounded-lg border border-border bg-background px-2 text-sm font-normal outline-none focus:border-primary"
                          />
                        </label>
                      </div>
                    </div>
                    {productError && <p role="alert" className="text-xs text-destructive">{productError}</p>}
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="submit"
                        disabled={isAddingProduct || !newProductName.trim()}
                        className="inline-flex h-7 items-center justify-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                      >
                        {isAddingProduct ? <Loader2 className="size-3 animate-spin" /> : t('form.reply.saveProduct')}
                      </button>
                    </div>
                  </form>
                )}

                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                >
                  <option value="all">{t('form.reply.allProducts')}</option>
                  {products.map((p) => {
                    const priceLabel = p.price != null ? `${p.price} ${p.currency || ''}` : ''
                    const stockLabel = p.stock_count != null ? `(${p.stock_count} in stock)` : ''
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name} {priceLabel ? `· ${priceLabel}` : ''} {stockLabel}
                      </option>
                    )
                  })}
                </select>
                {productsLoadError && <p role="status" className="mt-2 text-xs text-amber-700 dark:text-amber-400">{t('form.reply.productsLoadFailed')}</p>}
              </div>

              {/* Optional Additional Business Context */}
              <div className="mt-4 grid gap-2">
                <label className="text-xs font-medium text-foreground">
                  {t('form.reply.businessContext')}{' '}
                  <span className="font-normal text-muted-foreground">({t('form.common.optional')})</span>
                </label>
                <input
                  value={businessContext}
                  suppressHydrationWarning
                  onChange={(e) => setBusinessContext(e.target.value)}
                  placeholder="e.g., Free delivery above 500 EGP, open till 10 PM..."
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Settings & Action */}
        <div className="rounded-2xl border border-border/50 bg-card shadow-sm h-fit">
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

      {/* Error Banner */}
      {error && (
        <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}
      {actionError && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">{actionError}</div>}

      {/* Verified Facts Banner */}
      {usedProducts.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-2.5 text-xs">
          <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
            {t('form.reply.verifiedBadge')}:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {usedProducts.map((p, idx) => (
              <span
                key={idx}
                className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-800 dark:text-emerald-300"
              >
                {p.name}
                {p.price != null ? ` (${p.price} ${p.currency || ''})` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Generated Replies Cards */}
      {replies.length > 0 && (
        <div className="space-y-4">
          {(savedIndex !== null || copiedIndex !== null) && <p role="status" aria-live="polite" className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">{savedIndex !== null ? t('form.reply.savedNext') : t('form.reply.copiedNext')}</p>}
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">{t('form.reply.suggested')}</h3>
            <span className="text-xs text-muted-foreground">{replies.length} suggestions</span>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {editableReplies.map((reply, index) => (
              <div
                key={index}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="p-4 flex-1">
                  <div className="flex items-center justify-between pb-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-primary">Option #{index + 1}</span>
                    <span>{t('form.common.chars', { count: String(reply.length) })}</span>
                  </div>
                  <textarea
                    value={reply}
                    disabled={isGenerating}
                    onChange={(e) => {
                      const updated = [...editableReplies]
                      updated[index] = e.target.value
                      setEditableReplies(updated)
                    }}
                    className={cn(
                      'w-full min-h-[110px] resize-none rounded-lg border border-transparent bg-transparent p-1 text-sm leading-relaxed text-foreground outline-none focus:border-border focus:bg-muted/30',
                      isArabic && 'text-right font-arabic',
                    )}
                    dir={isArabic ? 'rtl' : 'ltr'}
                  />
                </div>

                <div className="flex items-center justify-between border-t border-border/50 px-4 py-2.5 bg-muted/10 rounded-b-2xl">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => copyReply(reply, index)}
                      className={cn(
                        'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-all',
                        copiedIndex === index
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {copiedIndex === index ? <Check className="size-3" /> : <Copy className="size-3" />}
                      {copiedIndex === index ? t('form.common.copied') : t('form.common.copy')}
                    </button>
                    <button
                      type="button"
                      onClick={() => saveToInbox(reply, index)}
                      disabled={savingIndex !== null}
                      className={cn(
                        'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-all',
                        savedIndex === index
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {savingIndex === index ? <Loader2 className="size-3 animate-spin" /> : savedIndex === index ? <Check className="size-3" /> : <Save className="size-3" />}
                      {savingIndex === index ? t('form.reply.saving') : savedIndex === index ? t('form.reply.saved') : t('form.reply.saveInbox')}
                    </button>
                  </div>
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
