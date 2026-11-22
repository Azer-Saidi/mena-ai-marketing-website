'use client'

import * as React from 'react'
import Link from 'next/link'
import { CircleAlert, Download, Edit2, FileUp, Package, Plus, RefreshCw, Search } from 'lucide-react'
import { toast } from 'sonner'
import { FormFeedback } from '@/components/dashboard/form-feedback'
import { useApp } from '@/components/providers'
import { resolveApiError } from '@/lib/resolve-api-message'
import type { ProductRow } from '@/lib/products/types'
import { parseProductFile, productsToCsv, productsToXlsx } from '@/lib/products/spreadsheet'

type ProductForm = {
  name: string
  price: string
  currency: string
  stock_count: string
  category: string
  sku: string
}

const emptyForm: ProductForm = {
  name: '',
  price: '',
  currency: '',
  stock_count: '',
  category: '',
  sku: '',
}

type StatusFilter = 'active' | 'inactive' | 'all'
type AvailabilityFilter = 'all' | 'available' | 'unavailable' | 'unknown'
type SortOrder = 'recent' | 'name' | 'price'

export function ProductsView({ initialNeedsReview = false }: { initialNeedsReview?: boolean }) {
  const { t, lang } = useApp()
  const [products, setProducts] = React.useState<ProductRow[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState(false)
  const [isDemo, setIsDemo] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('active')
  const [availabilityFilter, setAvailabilityFilter] = React.useState<AvailabilityFilter>('all')
  const [categoryFilter, setCategoryFilter] = React.useState('all')
  const [sortOrder, setSortOrder] = React.useState<SortOrder>('recent')
  const [needsReviewOnly, setNeedsReviewOnly] = React.useState(initialNeedsReview)
  const [staleBefore, setStaleBefore] = React.useState(0)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<ProductForm | null>(null)
  const [formError, setFormError] = React.useState('')
  const [isSaving, setIsSaving] = React.useState(false)
  const [isImporting, setIsImporting] = React.useState(false)
  const [importMessage, setImportMessage] = React.useState('')
  const [importError, setImportError] = React.useState('')
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const loadProducts = React.useCallback(async () => {
    setIsLoading(true)
    setLoadError(false)
    try {
      const response = await fetch('/api/products?status=all')
      const data = await response.json()
      if (!response.ok) throw new Error(resolveApiError(data, t))
      setProducts(Array.isArray(data.products) ? data.products : [])
      setIsDemo(data.isDemo === true)
      setStaleBefore(Date.now() - 30 * 24 * 60 * 60 * 1000)
    } catch {
      setLoadError(true)
    } finally {
      setIsLoading(false)
    }
  }, [t])

  const exportProducts = (format: 'csv' | 'xlsx') => {
    if (!products.length) { toast.error(t('dash.products.importExport.emptyExport')); return }
    const content = format === 'csv' ? new Blob([productsToCsv(products)], { type: 'text/csv;charset=utf-8' }) : new Blob([productsToXlsx(products)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(content)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `mena-ai-products.${format}`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const importProducts = async (file?: File) => {
    if (!file) return
    setIsImporting(true); setImportError(''); setImportMessage('')
    try {
      const rows = await parseProductFile(file)
      if (rows.length > 500) throw new Error(t('dash.products.importExport.maxRows'))
      const response = await fetch('/api/products/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ products: rows }) })
      const result = await response.json()
      if (!response.ok) throw new Error(resolveApiError(result, t) || result.error || t('dash.products.importExport.failed'))
      const summary = t('dash.products.importExport.summary', { created: String(result.created), updated: String(result.updated) })
      const failures = Array.isArray(result.errors) ? result.errors as Array<{ row: number; message: string }> : []
      setImportMessage(failures.length ? `${summary} ${t('dash.products.importExport.rowErrors', { count: String(failures.length), details: failures.slice(0, 3).map((item) => `${item.row}: ${item.message}`).join('; ') })}` : summary)
      await loadProducts()
    } catch (error) {
      setImportError(error instanceof Error ? error.message : t('dash.products.importExport.failed'))
    } finally {
      setIsImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  React.useEffect(() => {
    const request = window.setTimeout(() => void loadProducts(), 0)
    return () => window.clearTimeout(request)
  }, [loadProducts])

  const categories = Array.from(new Set(products.map((product) => product.category?.trim()).filter((value): value is string => Boolean(value))))
  const needsReview = (product: ProductRow) => {
    const missingFact = product.price == null || !product.currency?.trim() || product.stock_count == null
    const updatedAt = product.updated_at ? new Date(product.updated_at).getTime() : Number.NaN
    const stale = staleBefore > 0 && Number.isFinite(updatedAt) && updatedAt < staleBefore
    return missingFact || stale
  }
  const visibleProducts = products
    .filter((product) => statusFilter === 'all' || (statusFilter === 'active' ? product.is_active : !product.is_active))
    .filter((product) => !query.trim() || `${product.name} ${product.sku ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((product) => categoryFilter === 'all' || product.category === categoryFilter)
    .filter((product) => {
      if (availabilityFilter === 'available') return product.stock_count != null && product.stock_count > 0
      if (availabilityFilter === 'unavailable') return product.stock_count === 0
      if (availabilityFilter === 'unknown') return product.stock_count == null
      return true
    })
    .filter((product) => !needsReviewOnly || needsReview(product))
    .sort((a, b) => {
      if (sortOrder === 'name') return a.name.localeCompare(b.name, lang)
      if (sortOrder === 'price') return (a.price ?? Number.POSITIVE_INFINITY) - (b.price ?? Number.POSITIVE_INFINITY)
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    })

  const openCreateForm = () => {
    setEditingId(null)
    setForm({ ...emptyForm })
    setFormError('')
    window.setTimeout(() => document.getElementById('product-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }

  const openEditForm = (product: ProductRow) => {
    setEditingId(product.id)
    setForm({
      name: product.name,
      price: product.price == null ? '' : String(product.price),
      currency: product.currency ?? '',
      stock_count: product.stock_count == null ? '' : String(product.stock_count),
      category: product.category ?? '',
      sku: product.sku ?? '',
    })
    setFormError('')
    window.setTimeout(() => document.getElementById('product-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!form) return
    if (form.price && !form.currency.trim()) {
      setFormError(t('form.reply.currencyRequired'))
      return
    }
    setIsSaving(true)
    setFormError('')
    try {
      const payload = {
        name: form.name,
        price: form.price === '' ? null : Number(form.price),
        currency: form.currency.trim() || null,
        stock_count: form.stock_count === '' ? null : Number(form.stock_count),
        category: form.category.trim() || null,
        sku: form.sku.trim() || null,
      }
      const response = await fetch(editingId ? `/api/products/${editingId}` : '/api/products', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(resolveApiError(data, t) || t('dash.products.saveError'))
      setForm(null)
      setEditingId(null)
      toast.success(t('dash.products.saved'))
      await loadProducts()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : t('dash.products.saveError'))
    } finally {
      setIsSaving(false)
    }
  }

  const setProductActive = async (product: ProductRow) => {
    if (isDemo) return
    if (product.is_active && !window.confirm(t('dash.products.confirmDeactivate', { name: product.name }))) return
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !product.is_active }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(resolveApiError(data, t))
      toast.success(t(product.is_active ? 'dash.products.deactivated' : 'dash.products.reactivated'))
      await loadProducts()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('dash.products.saveError'))
    }
  }

  const formatPrice = (product: ProductRow) => {
    if (product.price == null) return '—'
    if (!product.currency) return new Intl.NumberFormat(lang, { maximumFractionDigits: 3 }).format(product.price)
    try {
      return new Intl.NumberFormat(lang, { style: 'currency', currency: product.currency }).format(product.price)
    } catch {
      return `${new Intl.NumberFormat(lang, { maximumFractionDigits: 3 }).format(product.price)} ${product.currency}`
    }
  }

  const availabilityLabel = (product: ProductRow) => {
    if (product.stock_count == null) return t('dash.products.availability.unknown')
    if (product.stock_count === 0) return t('dash.products.availability.unavailable')
    return `${t('dash.products.availability.available')} (${new Intl.NumberFormat(lang).format(product.stock_count)})`
  }

  const reviewBadge = (product: ProductRow) => needsReview(product) ? (
    <span title={t('dash.products.reviewReason')} className="inline-flex min-h-6 items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 text-xs font-medium text-amber-800 dark:text-amber-300">
      <CircleAlert className="size-3.5" />{t('dash.products.needsReview')}
    </span>
  ) : null

  const productActions = (product: ProductRow) => (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={isDemo} onClick={() => openEditForm(product)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50">
        <Edit2 className="size-3.5" />{t('dash.products.edit')}
      </button>
      {product.is_active && <Link href={`/dashboard/reply-bot?product=${encodeURIComponent(product.id)}`} className="inline-flex min-h-10 items-center rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{t('dash.products.useInReply')}</Link>}
      <button type="button" disabled={isDemo} onClick={() => void setProductActive(product)} className="inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-medium text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50">
        {t(product.is_active ? 'dash.products.deactivate' : 'dash.products.reactivate')}
      </button>
    </div>
  )

  return (
    <div className="grid gap-5">
      <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t('dash.products.description')}</p>
        <button type="button" disabled={isDemo} onClick={openCreateForm} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50">
          <Plus className="size-4" />{t('dash.products.add')}
        </button>
      </section>

      {!isDemo && <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between" aria-label={t('dash.products.importExport.title')}>
        <div className="min-w-0"><h2 className="text-sm font-semibold">{t('dash.products.importExport.title')}</h2><p className="mt-1 text-xs text-muted-foreground">{t('dash.products.importExport.help')}</p>
          {importMessage && <p role="status" className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">{importMessage}</p>}
          {importError && <p role="alert" className="mt-2 text-xs text-destructive">{importError}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <input ref={fileInputRef} type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" aria-label={t('dash.products.importExport.chooseFile')} onChange={(event) => void importProducts(event.target.files?.[0])} />
          <button type="button" disabled={isImporting} onClick={() => fileInputRef.current?.click()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"><FileUp className="size-4" />{isImporting ? t('dash.products.importExport.importing') : t('dash.products.importExport.import')}</button>
          <button type="button" onClick={() => exportProducts('csv')} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><Download className="size-4" />{t('dash.products.importExport.csv')}</button>
          <button type="button" onClick={() => exportProducts('xlsx')} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><Download className="size-4" />{t('dash.products.importExport.xlsx')}</button>
        </div>
      </section>}

      {isDemo && <p role="status" className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm"><span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold">{t('dash.products.sample')}</span>{t('dash.products.sampleHint')}</p>}

      {form && <section id="product-editor" className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-labelledby="product-form-title">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div><h2 id="product-form-title" className="font-heading text-lg font-semibold">{t(editingId ? 'dash.products.form.editTitle' : 'dash.products.form.addTitle')}</h2><p className="mt-1 text-sm text-muted-foreground">{t('dash.products.form.description')}</p></div>
          <button type="button" onClick={() => { setForm(null); setEditingId(null) }} className="min-h-10 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{t('dash.products.form.cancel')}</button>
        </div>
        <form onSubmit={saveProduct} className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">{t('dash.products.form.name')} <span className="text-xs text-muted-foreground">{t('form.common.required')}</span><input required minLength={2} maxLength={120} autoComplete="off" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="h-11 rounded-lg border border-border bg-background px-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /></label>
          <label className="grid gap-1.5 text-sm font-medium">{t('dash.products.form.price')} <span className="text-xs font-normal text-muted-foreground">{t('form.common.optional')}</span><input type="number" min="0" step="any" inputMode="decimal" dir="ltr" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} aria-describedby="product-price-hint" className="h-11 rounded-lg border border-border bg-background px-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /><span id="product-price-hint" className="text-xs font-normal text-muted-foreground">{t('dash.products.form.priceHint')}</span></label>
          <label className="grid gap-1.5 text-sm font-medium">{t('dash.products.form.currency')} <span className="text-xs font-normal text-muted-foreground">{form.price ? t('form.common.required') : t('form.common.optional')}</span><input type="text" dir="ltr" autoCapitalize="characters" maxLength={3} value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} aria-describedby="product-currency-hint" className="h-11 rounded-lg border border-border bg-background px-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /><span id="product-currency-hint" className="text-xs font-normal text-muted-foreground">{t('dash.products.form.currencyHint')}</span></label>
          <label className="grid gap-1.5 text-sm font-medium">{t('dash.products.form.stock')} <span className="text-xs font-normal text-muted-foreground">{t('form.common.optional')}</span><input type="number" min="0" step="1" inputMode="numeric" dir="ltr" value={form.stock_count} onChange={(event) => setForm({ ...form, stock_count: event.target.value })} aria-describedby="product-stock-hint" className="h-11 rounded-lg border border-border bg-background px-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /><span id="product-stock-hint" className="text-xs font-normal text-muted-foreground">{t('dash.products.form.stockHint')}</span></label>
          <label className="grid gap-1.5 text-sm font-medium">{t('dash.products.form.category')} <span className="text-xs font-normal text-muted-foreground">{t('form.common.optional')}</span><input maxLength={80} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="h-11 rounded-lg border border-border bg-background px-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /></label>
          <label className="grid gap-1.5 text-sm font-medium">{t('dash.products.form.sku')} <span className="text-xs font-normal text-muted-foreground">{t('form.common.optional')}</span><input dir="auto" maxLength={80} value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} className="h-11 rounded-lg border border-border bg-background px-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /></label>
          {formError && <FormFeedback className="sm:col-span-2">{formError}</FormFeedback>}
          <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => { setForm(null); setEditingId(null) }} className="min-h-11 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted">{t('dash.products.form.cancel')}</button>
            <button type="submit" disabled={isSaving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
              {isSaving && <RefreshCw className="size-4 animate-spin" />}{isSaving ? t('dash.products.saving') : t('dash.products.form.save')}
            </button>
          </div>
        </form>
      </section>}

      <section className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4" aria-label={t('dash.products.filters')}>
        <label className="relative sm:col-span-2 lg:col-span-1"><span className="sr-only">{t('dash.products.search')}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('dash.products.search')} className="h-11 w-full rounded-lg border border-border bg-background ps-9 pe-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /></label>
        <label><span className="sr-only">{t('dash.products.status.all')}</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)} className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"><option value="active">{t('dash.products.status.active')}</option><option value="inactive">{t('dash.products.status.inactive')}</option><option value="all">{t('dash.products.status.all')}</option></select></label>
        <label><span className="sr-only">{t('dash.products.availability.all')}</span><select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value as AvailabilityFilter)} className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"><option value="all">{t('dash.products.availability.all')}</option><option value="available">{t('dash.products.availability.available')}</option><option value="unavailable">{t('dash.products.availability.unavailable')}</option><option value="unknown">{t('dash.products.availability.unknown')}</option></select></label>
        <label><span className="sr-only">{t('dash.products.category.all')}</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"><option value="all">{t('dash.products.category.all')}</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-4">
          <label className="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={needsReviewOnly} onChange={(event) => setNeedsReviewOnly(event.target.checked)} className="size-4 accent-primary" />{t('dash.products.needsReview')}</label>
          <label className="flex items-center gap-2 text-sm"><span>{t('dash.products.sort.label')}</span><select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as SortOrder)} className="h-10 rounded-lg border border-border bg-background px-3"><option value="recent">{t('dash.products.sort.recent')}</option><option value="name">{t('dash.products.sort.name')}</option><option value="price">{t('dash.products.sort.price')}</option></select></label>
        </div>
      </section>

      {isLoading ? (
        <div aria-busy="true" className="grid gap-3"><div className="h-20 animate-pulse rounded-xl bg-muted" /><div className="h-20 animate-pulse rounded-xl bg-muted" /><div className="h-20 animate-pulse rounded-xl bg-muted" /></div>
      ) : loadError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm"><span>{t('dash.products.loadError')}</span><button type="button" onClick={() => void loadProducts()} className="min-h-10 font-semibold text-primary underline">{t('dash.products.retry')}</button></div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-5 py-12 text-center">
          <Package className="mx-auto size-8 text-muted-foreground" />
          <h2 className="mt-3 font-heading text-lg font-semibold">{t('dash.products.empty.title')}</h2>
          <p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">{t('dash.products.empty.desc')}</p>
          <button type="button" disabled={isDemo} onClick={openCreateForm} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"><Plus className="size-4" />{t('dash.products.add')}</button>
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t('dash.products.noMatches')}</div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-border bg-card lg:block">
            <table className="w-full min-w-[900px] border-collapse text-start text-sm">
              <thead><tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground"><th className="px-4 py-3 text-start">{t('dash.products.column.product')}</th><th className="px-4 py-3 text-start">{t('dash.products.column.category')}</th><th className="px-4 py-3 text-start">{t('dash.products.column.price')}</th><th className="px-4 py-3 text-start">{t('dash.products.column.availability')}</th><th className="px-4 py-3 text-start">{t('dash.products.column.status')}</th><th className="px-4 py-3 text-start">{t('dash.products.column.updated')}</th><th className="px-4 py-3 text-start">{t('dash.products.column.actions')}</th></tr></thead>
              <tbody className="divide-y divide-border">{visibleProducts.map((product) => (
                <tr key={product.id} className="align-top">
                  <td className="px-4 py-4"><div className="flex items-start gap-2"><div><p className="font-semibold"><bdi dir="auto">{product.name}</bdi></p>{reviewBadge(product)}</div></div></td>
                  <td className="px-4 py-4 text-muted-foreground"><span>{product.category || '—'}</span>{product.sku && <span className="mt-1 block text-xs"><bdi dir="auto">{product.sku}</bdi></span>}</td>
                  <td className="px-4 py-4"><bdi dir="ltr">{formatPrice(product)}</bdi></td>
                  <td className="px-4 py-4">{availabilityLabel(product)}</td>
                  <td className="px-4 py-4">{t(product.is_active ? 'dash.products.status.active' : 'dash.products.status.inactive')}</td>
                  <td className="px-4 py-4 text-muted-foreground">{product.updated_at ? new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(new Date(product.updated_at)) : '—'}</td>
                  <td className="px-4 py-4">{productActions(product)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="grid gap-3 lg:hidden">{visibleProducts.map((product) => (
            <article key={product.id} className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold"><bdi dir="auto">{product.name}</bdi></h2>{reviewBadge(product)}</div><span className="shrink-0 rounded-full bg-muted px-2 py-1 text-xs">{t(product.is_active ? 'dash.products.status.active' : 'dash.products.status.inactive')}</span></div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm"><div><dt className="text-xs text-muted-foreground">{t('dash.products.column.price')}</dt><dd dir="ltr">{formatPrice(product)}</dd></div><div><dt className="text-xs text-muted-foreground">{t('dash.products.column.availability')}</dt><dd>{availabilityLabel(product)}</dd></div><div><dt className="text-xs text-muted-foreground">{t('dash.products.form.category')}</dt><dd>{product.category || '—'}</dd></div><div><dt className="text-xs text-muted-foreground">{t('dash.products.column.updated')}</dt><dd>{product.updated_at ? new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(new Date(product.updated_at)) : '—'}</dd></div></dl>
              {product.sku && <p className="text-xs text-muted-foreground">{t('dash.products.form.sku')}: <bdi dir="auto">{product.sku}</bdi></p>}
              {productActions(product)}
            </article>
          ) )}</div>
        </>
      )}
    </div>
  )
}
