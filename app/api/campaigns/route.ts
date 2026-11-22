import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'
import { parseCampaignPayload } from '@/lib/campaigns/validation'
import { validateCampaignAssociations } from '@/lib/campaigns/validate-associations'

const isMissingCampaignTable = (error: { code?: string }) => error.code === '42P01' || error.code === 'PGRST205'
const migrationNotice = 'Campaign briefs are not configured yet. Apply supabase/migrations/20261122_campaign_briefs.sql in Supabase and retry.'
const postLinkMigrationNotice = 'Campaign post linking is not configured yet. Apply supabase/migrations/20261122_campaign_post_link.sql in Supabase and retry.'

async function getOwner() {
  if (!isSupabaseConfigured) return { error: apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503) }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: apiError(ApiErrorCode.AUTH_REQUIRED, 401) }
  return { supabase, user }
}

export async function GET() {
  const context = await getOwner()
  if ('error' in context) return context.error
  const { data, error } = await context.supabase.from('campaigns').select('*').eq('user_id', context.user.id).order('updated_at', { ascending: false }).limit(100)
  if (error) return NextResponse.json({ error: isMissingCampaignTable(error) ? migrationNotice : 'Could not load campaigns.' }, { status: isMissingCampaignTable(error) ? 503 : 500 })
  const campaigns = data ?? []
  if (!campaigns.length) return NextResponse.json({ campaigns })
  const { data: posts, error: postsError } = await context.supabase.from('posts').select('id, campaign_id, topic, platform, status, image_alt, scheduled_for, created_at').eq('user_id', context.user.id).in('campaign_id', campaigns.map((campaign) => campaign.id)).order('created_at', { ascending: false })
  if (postsError) return NextResponse.json({ error: postsError.code === 'PGRST204' || postsError.code === '42703' ? postLinkMigrationNotice : 'Could not load campaign posts.' }, { status: postsError.code === 'PGRST204' || postsError.code === '42703' ? 503 : 500 })
  return NextResponse.json({ campaigns: campaigns.map((campaign) => ({ ...campaign, posts: (posts ?? []).filter((post) => post.campaign_id === campaign.id) })) })
}

export async function POST(request: Request) {
  const ipLimit = await enforceIpRateLimit(request, 'campaigns')
  if (ipLimit) return ipLimit
  const context = await getOwner()
  if ('error' in context) return context.error
  const userLimit = await enforceUserRateLimit(context.user.id, 'campaigns')
  if (userLimit) return userLimit
  let body: unknown
  try { body = await request.json() } catch { return apiError(ApiErrorCode.INVALID_JSON, 400) }
  const parsed = parseCampaignPayload(body)
  if (!parsed.data) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const associationError = await validateCampaignAssociations(context.supabase, context.user.id, parsed.data)
  if (associationError) return NextResponse.json({ error: associationError }, { status: 400 })
  const { data, error } = await context.supabase.from('campaigns').insert({ ...parsed.data, user_id: context.user.id }).select('*').single()
  if (error) return NextResponse.json({ error: isMissingCampaignTable(error) ? migrationNotice : 'Could not save the campaign brief.' }, { status: isMissingCampaignTable(error) ? 503 : 500 })
  return NextResponse.json({ campaign: data }, { status: 201 })
}
