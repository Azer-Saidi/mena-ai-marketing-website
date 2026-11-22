'use client'

import * as React from 'react'
import Link from 'next/link'
import { CalendarDays, Megaphone, Plus, Save, X } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/components/providers'
import { FormFeedback } from '@/components/dashboard/form-feedback'

type Campaign = {
  id: string; name: string; goal: string; audience: string; product_id: string | null; offer_id: string | null
  market: string; channels: string[]; language: string; tone: string; start_date: string | null; end_date: string | null
  budget: number | null; budget_currency: string | null; success_measure: string | null; status: string; updated_at: string
  posts?: Array<{ id: string; topic: string; platform: string; status: string; image_alt: string | null; scheduled_for: string | null; created_at: string }>
}
type Option = { id: string; name: string; is_active?: boolean; is_approved?: boolean; discount?: string | null }
type BriefForm = Omit<Campaign, 'id' | 'status' | 'updated_at'>

const blankForm: BriefForm = {
  name: '', goal: '', audience: '', product_id: null, offer_id: null, market: '', channels: ['instagram'],
  language: 'ar', tone: 'friendly', start_date: null, end_date: null, budget: null, budget_currency: '', success_measure: '',
}
const channels = ['instagram', 'facebook', 'whatsapp_status', 'email'] as const

function asLocalDateTimeInput(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}

function defaultScheduleValue(campaign: Campaign) {
  const now = new Date()
  const target = campaign.start_date ? new Date(`${campaign.start_date}T09:00:00`) : new Date(now.getTime() + 60 * 60_000)
  if (target.getTime() <= now.getTime()) target.setTime(now.getTime() + 60 * 60_000)
  return asLocalDateTimeInput(target)
}

function isFutureSchedule(value: string) {
  return new Date(value).getTime() > new Date().getTime()
}

export function CampaignBriefs() {
  const { t, lang } = useApp()
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([])
  const [products, setProducts] = React.useState<Option[]>([])
  const [offers, setOffers] = React.useState<Option[]>([])
  const [form, setForm] = React.useState<BriefForm | null>(null)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)
  const [error, setError] = React.useState('')
  const [scheduleInputs, setScheduleInputs] = React.useState<Record<string, string>>({})
  const [schedulingId, setSchedulingId] = React.useState<string | null>(null)
  const formRef = React.useRef<HTMLDivElement>(null)

  const load = React.useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const [campaignResponse, productResponse, offerResponse] = await Promise.all([
        fetch('/api/campaigns'), fetch('/api/products?status=active'), fetch('/api/reply-offers'),
      ])
      const [campaignData, productData, offerData] = await Promise.all([campaignResponse.json(), productResponse.json(), offerResponse.json()])
      if (!campaignResponse.ok) throw new Error(campaignData.error || t('campaigns.loadFailed'))
      if (!productResponse.ok) throw new Error(productData.error || t('campaigns.loadFailed'))
      if (!offerResponse.ok) throw new Error(offerData.error || t('campaigns.loadFailed'))
      const loadedCampaigns = (Array.isArray(campaignData.campaigns) ? campaignData.campaigns : []) as Campaign[]
      setCampaigns(loadedCampaigns)
      setScheduleInputs(Object.fromEntries(loadedCampaigns.flatMap((campaign) => (campaign.posts ?? []).filter((post) => !post.scheduled_for).map((post) => [post.id, defaultScheduleValue(campaign)]))))
      setProducts(Array.isArray(productData.products) ? productData.products : [])
      setOffers(Array.isArray(offerData.offers) ? offerData.offers.filter((offer: Option) => offer.is_approved) : [])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('campaigns.loadFailed'))
    } finally { setIsLoading(false) }
  }, [t])

  React.useEffect(() => {
    const request = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(request)
  }, [load])

  function startNew() {
    setEditingId(null); setForm({ ...blankForm, language: lang }); setError('')
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }

  function edit(campaign: Campaign) {
    setEditingId(campaign.id)
    setForm({
      name: campaign.name, goal: campaign.goal, audience: campaign.audience, product_id: campaign.product_id,
      offer_id: campaign.offer_id, market: campaign.market, channels: campaign.channels, language: campaign.language,
      tone: campaign.tone, start_date: campaign.start_date, end_date: campaign.end_date, budget: campaign.budget,
      budget_currency: campaign.budget_currency || '', success_measure: campaign.success_measure || '',
    })
    setError('')
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }

  function setField<K extends keyof BriefForm>(key: K, value: BriefForm[K]) {
    setForm((current) => current ? { ...current, [key]: value } : current)
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) return
    setIsSaving(true); setError('')
    try {
      const response = await fetch(editingId ? `/api/campaigns/${editingId}` : '/api/campaigns', {
        method: editingId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, budget: form.budget === null ? null : Number(form.budget), budget_currency: form.budget_currency || null, success_measure: form.success_measure || null }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || t('campaigns.saveFailed'))
      toast.success(t(editingId ? 'campaigns.updated' : 'campaigns.saved'))
      setForm(null); setEditingId(null); await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : t('campaigns.saveFailed')) }
    finally { setIsSaving(false) }
  }

  const fieldClass = 'min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15'
  const labelClass = 'grid gap-1.5 text-sm font-medium'
  const options: Record<string, string> = {
    instagram: t('campaigns.channel.instagram'), facebook: t('campaigns.channel.facebook'),
    whatsapp_status: t('campaigns.channel.whatsapp'), email: t('campaigns.channel.email'),
  }
  const postStatusLabels: Record<string, string> = {
    draft: t('campaigns.postStatus.draft'), scheduled: t('campaigns.postStatus.scheduled'),
    published: t('campaigns.postStatus.published'), failed: t('campaigns.postStatus.failed'),
    approved: t('campaigns.postStatus.approved'), handed_off: t('campaigns.postStatus.handedOff'),
  }
  const formatDate = (value: string) => new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`))
  const formatDateTime = (value: string) => new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

  async function scheduleCampaignPost(campaign: Campaign, post: NonNullable<Campaign['posts']>[number]) {
    const localValue = scheduleInputs[post.id]
    if (!localValue || !Number.isFinite(new Date(localValue).getTime())) return
    const scheduledFor = new Date(localValue).toISOString()
    if (!isFutureSchedule(scheduledFor)) { toast.error(t('campaigns.scheduleFuture')); return }
    setSchedulingId(post.id)
    try {
      const response = await fetch(`/api/calendar/${post.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduledFor, status: 'scheduled' }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || t('campaigns.scheduleFailed'))
      setCampaigns((current) => current.map((item) => item.id !== campaign.id ? item : {
        ...item,
        posts: item.posts?.map((entry) => entry.id === post.id ? { ...entry, status: data.item.status, scheduled_for: data.item.scheduled_for } : entry),
      }))
      toast.success(t('campaigns.scheduled'))
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : t('campaigns.scheduleFailed')) }
    finally { setSchedulingId(null) }
  }

  return <div className="grid gap-5">
    <section className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center">
      <div><h2 className="font-semibold">{t('campaigns.workspaceTitle')}</h2><p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t('campaigns.workspaceHint')}</p></div>
      {!form && <button type="button" onClick={startNew} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><Plus className="size-4" />{t('campaigns.new')}</button>}
    </section>

    {form && <section ref={formRef} className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-labelledby="campaign-form-title">
      <div className="mb-5 flex items-start justify-between gap-3"><div><h2 id="campaign-form-title" className="font-heading text-lg font-semibold">{t(editingId ? 'campaigns.editTitle' : 'campaigns.newTitle')}</h2><p className="mt-1 text-sm text-muted-foreground">{t('campaigns.formHint')}</p></div><button type="button" onClick={() => { setForm(null); setEditingId(null); setError('') }} aria-label={t('campaigns.cancel')} className="inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><X className="size-4" /></button></div>
      <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
        <label className={`${labelClass} md:col-span-2`}>{t('campaigns.name')}<input required minLength={2} maxLength={120} value={form.name} onChange={(event) => setField('name', event.target.value)} className={fieldClass} /></label>
        <label className={`${labelClass} md:col-span-2`}>{t('campaigns.goal')}<textarea required minLength={3} maxLength={1000} rows={3} value={form.goal} onChange={(event) => setField('goal', event.target.value)} className={`${fieldClass} py-3`} placeholder={t('campaigns.goalPlaceholder')} /></label>
        <label className={labelClass}>{t('campaigns.audience')}<input required minLength={2} maxLength={500} value={form.audience} onChange={(event) => setField('audience', event.target.value)} className={fieldClass} placeholder={t('campaigns.audiencePlaceholder')} /></label>
        <label className={labelClass}>{t('campaigns.market')}<input required list="campaign-market-options" maxLength={120} value={form.market} onChange={(event) => setField('market', event.target.value)} className={fieldClass} placeholder={t('campaigns.marketPlaceholder')} /><datalist id="campaign-market-options">{['saudi', 'bahrain', 'qatar', 'tunisia', 'other'].map((market) => <option key={market} value={t(`campaigns.market.${market}` as never)} />)}</datalist></label>
        <label className={labelClass}>{t('campaigns.product')}<select value={form.product_id || ''} onChange={(event) => setField('product_id', event.target.value || null)} className={fieldClass}><option value="">{t('campaigns.productOptional')}</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label>
        <label className={labelClass}>{t('campaigns.offer')}<select value={form.offer_id || ''} onChange={(event) => setField('offer_id', event.target.value || null)} className={fieldClass}><option value="">{t('campaigns.offerOptional')}</option>{offers.map((offer) => <option key={offer.id} value={offer.id}>{offer.name}{offer.discount ? ` · ${offer.discount}` : ''}</option>)}</select><span className="text-xs font-normal text-muted-foreground">{offers.length ? t('campaigns.approvedOffersOnly') : t('campaigns.noApprovedOffers')}</span></label>
        <fieldset className="grid gap-2 md:col-span-2"><legend className="mb-1 text-sm font-medium">{t('campaigns.channels')}</legend><div className="flex flex-wrap gap-2">{channels.map((channel) => <label key={channel} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10"><input type="checkbox" checked={form.channels.includes(channel)} onChange={(event) => setField('channels', event.target.checked ? [...new Set([...form.channels, channel])] : form.channels.filter((value) => value !== channel))} className="size-4 accent-primary" />{options[channel]}</label>)}</div></fieldset>
        <label className={labelClass}>{t('campaigns.language')}<select value={form.language} onChange={(event) => setField('language', event.target.value)} className={fieldClass}><option value="ar">{t('campaigns.language.ar')}</option><option value="en">{t('campaigns.language.en')}</option><option value="fr">{t('campaigns.language.fr')}</option></select></label>
        <label className={labelClass}>{t('campaigns.tone')}<select value={form.tone} onChange={(event) => setField('tone', event.target.value)} className={fieldClass}><option value="friendly">{t('campaigns.tone.friendly')}</option><option value="professional">{t('campaigns.tone.professional')}</option><option value="persuasive">{t('campaigns.tone.persuasive')}</option><option value="luxury">{t('campaigns.tone.luxury')}</option></select></label>
        <label className={labelClass}>{t('campaigns.startDate')}<input type="date" value={form.start_date || ''} onChange={(event) => setField('start_date', event.target.value || null)} className={fieldClass} /></label>
        <label className={labelClass}>{t('campaigns.endDate')}<input type="date" min={form.start_date || undefined} value={form.end_date || ''} onChange={(event) => setField('end_date', event.target.value || null)} className={fieldClass} /></label>
        <label className={labelClass}>{t('campaigns.budget')}<input type="number" min="0" step="any" inputMode="decimal" value={form.budget ?? ''} onChange={(event) => setField('budget', event.target.value === '' ? null : Number(event.target.value))} className={fieldClass} placeholder={t('campaigns.optional')} /></label>
        <label className={labelClass}>{t('campaigns.budgetCurrency')}<input maxLength={3} autoCapitalize="characters" value={form.budget_currency || ''} onChange={(event) => setField('budget_currency', event.target.value.toUpperCase())} className={fieldClass} placeholder="TND, SAR, BHD, QAR" /></label>
        <label className={`${labelClass} md:col-span-2`}>{t('campaigns.successMeasure')}<input maxLength={240} value={form.success_measure || ''} onChange={(event) => setField('success_measure', event.target.value)} className={fieldClass} placeholder={t('campaigns.successMeasurePlaceholder')} /></label>
        {error && <FormFeedback className="md:col-span-2">{error}</FormFeedback>}
        <div className="flex flex-wrap justify-end gap-2 md:col-span-2"><button type="button" onClick={() => { setForm(null); setEditingId(null) }} className="min-h-11 rounded-lg border border-border px-4 text-sm">{t('campaigns.cancel')}</button><button type="submit" disabled={isSaving} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60"><Save className="size-4" />{isSaving ? t('campaigns.saving') : t('campaigns.save')}</button></div>
      </form>
    </section>}

    {isLoading ? <div aria-busy="true" className="h-32 animate-pulse rounded-2xl bg-muted" /> : error && !form ? <div role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">{error}<button type="button" onClick={() => void load()} className="ms-3 underline">{t('campaigns.retry')}</button></div> : campaigns.length === 0 ? <section className="rounded-2xl border border-dashed border-border bg-card px-5 py-12 text-center"><Megaphone className="mx-auto size-8 text-muted-foreground"/><h2 className="mt-3 font-heading text-lg font-semibold">{t('campaigns.emptyTitle')}</h2><p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">{t('campaigns.emptyHint')}</p>{!form && <button type="button" onClick={startNew} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"><Plus className="size-4"/>{t('campaigns.startBrief')}</button>}</section> : <section className="grid gap-3" aria-label={t('campaigns.savedBriefs')}><h2 className="font-heading text-lg font-semibold">{t('campaigns.savedBriefs')}</h2>{campaigns.map((campaign) => <article key={campaign.id} className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold">{campaign.name}</h3><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{campaign.goal}</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{t('campaigns.status.draft')}</span></div><div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{campaign.market}</span><span>{campaign.channels.map((channel) => options[channel] || channel).join(', ')}</span><span>{t(`campaigns.language.${campaign.language}` as never)}</span>{campaign.product_id && <span>{t('campaigns.product')}: {products.find((product) => product.id === campaign.product_id)?.name || '—'}</span>}{campaign.offer_id && <span>{t('campaigns.offer')}: {offers.find((offer) => offer.id === campaign.offer_id)?.name || '—'}</span>}{(campaign.start_date || campaign.end_date) && <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5"/>{campaign.start_date ? formatDate(campaign.start_date) : '…'} – {campaign.end_date ? formatDate(campaign.end_date) : '…'}</span>}</div>{campaign.posts?.length ? <div className="grid gap-2 rounded-xl border border-border/70 bg-muted/15 p-3"><h4 className="text-xs font-semibold">{t('campaigns.linkedPosts')}</h4>{campaign.posts.slice(0, 3).map((post) => <div key={post.id} className="grid gap-2 rounded-lg border border-border/60 p-3 text-xs"><div className="flex flex-wrap justify-between gap-2"><span className="min-w-0 truncate font-medium">{post.topic}</span><span className="flex shrink-0 items-center gap-2 text-muted-foreground">{post.image_alt && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">{t('campaigns.visualAttached')}</span>}{post.platform} &middot; {postStatusLabels[post.status] || post.status}</span></div>{post.scheduled_for ? <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground"><span>{t('campaigns.scheduledFor', { date: formatDateTime(post.scheduled_for) })}</span><Link href="/dashboard/calendar" className="font-medium text-primary underline">{t('campaigns.openCalendar')}</Link></div> : <div className="flex flex-wrap items-end gap-2"><label className="grid flex-1 gap-1 text-muted-foreground">{t('campaigns.scheduleDateTime')}<input type="datetime-local" value={scheduleInputs[post.id] || ''} onChange={(event) => setScheduleInputs((current) => ({ ...current, [post.id]: event.target.value }))} className="min-h-10 min-w-56 rounded-lg border border-border bg-background px-2 text-foreground" /></label><button type="button" disabled={schedulingId !== null} onClick={() => void scheduleCampaignPost(campaign, post)} className="min-h-10 rounded-lg bg-primary px-3 font-semibold text-primary-foreground disabled:opacity-60">{schedulingId === post.id ? t('campaigns.saving') : t('campaigns.schedule')}</button></div>}</div>)}<Link href="/dashboard/posts" className="text-xs font-medium text-primary underline">{t('campaigns.viewPosts')}</Link></div> : <p className="text-xs text-muted-foreground">{t('campaigns.noLinkedPosts')}</p>}<div className="flex flex-wrap gap-2"><button type="button" onClick={() => edit(campaign)} className="min-h-10 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">{t('campaigns.edit')}</button><Link href={`/dashboard/post-generator?campaignId=${encodeURIComponent(campaign.id)}`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><Plus className="size-4"/>{t('campaigns.createPost')}</Link><Link href={`/dashboard/visuals?campaignId=${encodeURIComponent(campaign.id)}`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><Megaphone className="size-4"/>{t('campaigns.createVisual')}</Link></div></article>)}</section>}
  </div>
}
