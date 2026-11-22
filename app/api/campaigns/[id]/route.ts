import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'
import { parseCampaignPayload } from '@/lib/campaigns/validation'
import { validateCampaignAssociations } from '@/lib/campaigns/validate-associations'

const isMissingCampaignTable = (error: { code?: string }) => error.code === '42P01' || error.code === 'PGRST205'
const migrationNotice = 'Campaign briefs are not configured yet. Apply supabase/migrations/20261122_campaign_briefs.sql in Supabase and retry.'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured) return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  const { id } = await params
  const { data: campaign, error } = await supabase.from('campaigns').select('*').eq('id', id).eq('user_id', user.id).maybeSingle()
  if (error) return NextResponse.json({ error: isMissingCampaignTable(error) ? migrationNotice : 'Could not load this campaign.' }, { status: isMissingCampaignTable(error) ? 503 : 500 })
  if (!campaign) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 })
  const [productResult, offerResult] = await Promise.all([
    campaign.product_id ? supabase.from('products').select('id, name, price, currency, stock_count').eq('id', campaign.product_id).eq('user_id', user.id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    campaign.offer_id ? supabase.from('approved_offers').select('id, name, discount, start_date, end_date').eq('id', campaign.offer_id).eq('user_id', user.id).eq('is_approved', true).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ])
  return NextResponse.json({ campaign, product: productResult.data, offer: offerResult.data })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ipLimit = await enforceIpRateLimit(request, 'campaigns')
  if (ipLimit) return ipLimit
  if (!isSupabaseConfigured) return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  const userLimit = await enforceUserRateLimit(user.id, 'campaigns')
  if (userLimit) return userLimit
  let body: unknown
  try { body = await request.json() } catch { return apiError(ApiErrorCode.INVALID_JSON, 400) }
  const parsed = parseCampaignPayload(body)
  if (!parsed.data) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const associationError = await validateCampaignAssociations(supabase, user.id, parsed.data)
  if (associationError) return NextResponse.json({ error: associationError }, { status: 400 })
  const { id } = await params
  const { data, error } = await supabase.from('campaigns').update({ ...parsed.data, updated_at: new Date().toISOString() }).eq('id', id).eq('user_id', user.id).select('*').maybeSingle()
  if (error) return NextResponse.json({ error: isMissingCampaignTable(error) ? migrationNotice : 'Could not update the campaign brief.' }, { status: isMissingCampaignTable(error) ? 503 : 500 })
  if (!data) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 })
  return NextResponse.json({ campaign: data })
}
